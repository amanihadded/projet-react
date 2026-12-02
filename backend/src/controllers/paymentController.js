const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const stripeService = require('../services/stripeService');
const { markOrderPaid, markOrderFailed } = require('../services/orderService');
const { getSessionId } = require('./cartController');
const canSeeOrder = require('../utils/orderAccess');

const SHIPPING_FIELDS = ['fullName', 'address', 'city', 'postalCode'];

/**
 * Stripe ne prend pas en charge le dinar tunisien (TND) :
 * le montant est converti dans une devise Stripe (EUR par défaut) au taux configuré.
 */
function toStripeCharge(amountTnd) {
  const currency = (process.env.STRIPE_CURRENCY || 'eur').toLowerCase();
  const rate = Number(process.env.TND_TO_STRIPE_RATE) || 0.29;
  return { currency, amount: Math.max(0.5, Math.round(amountTnd * rate * 100) / 100) };
}

/**
 * 1. Recalcule le montant côté serveur à partir du panier (jamais depuis le client)
 * 2. Crée la commande en statut "pending"
 * 3. Crée le PaymentIntent Stripe et renvoie le client_secret au front
 */
exports.createPaymentIntent = asyncHandler(async (req, res) => {
  const sessionId = getSessionId(req);
  const { shipping = {} } = req.body;
  const email = (req.body.email || req.user?.email || '').trim();

  if (!/^\S+@\S+\.\S+$/.test(email)) throw new AppError('Email invalide', 400);
  const missing = SHIPPING_FIELDS.filter((f) => !String(shipping[f] || '').trim());
  if (missing.length) throw new AppError(`Adresse incomplète : ${missing.join(', ')}`, 400);

  const cart = await Cart.findOne({ sessionId }).populate('items.product');
  const items = (cart?.items || []).filter((i) => i.product);
  if (!items.length) throw new AppError('Le panier est vide', 400);

  for (const { product, quantity } of items) {
    if (quantity > product.stock) throw new AppError(`Stock insuffisant pour « ${product.name} »`, 400);
  }

  // Prix de la boutique en dinars (TND, 3 décimales)
  const totalAmount = Math.round(items.reduce((s, i) => s + i.product.price * i.quantity, 0) * 1000) / 1000;
  const currency = process.env.CURRENCY || 'tnd';
  const charge = toStripeCharge(totalAmount);

  const order = await Order.create({
    user: req.user?._id || null,
    sessionId,
    email,
    shipping,
    items: items.map(({ product, quantity }) => ({
      product: product._id,
      name: product.name,
      image: product.image,
      price: product.price,
      quantity,
    })),
    totalAmount,
    currency,
    chargedAmount: charge.amount,
    chargedCurrency: charge.currency,
    status: 'pending',
  });

  try {
    const intent = await stripeService.createPaymentIntent({
      amount: charge.amount,
      currency: charge.currency,
      email,
      metadata: { app: 'techleaf', orderId: order._id.toString(), totalTnd: String(totalAmount) },
    });
    order.stripePaymentIntentId = intent.id;
    await order.save();
    res.status(201).json({
      clientSecret: intent.client_secret,
      orderId: order._id,
      amount: totalAmount,
      currency,
      chargedAmount: charge.amount,
      chargedCurrency: charge.currency,
    });
  } catch (err) {
    order.status = 'failed';
    await order.save();
    throw err.statusCode ? err : new AppError(`Erreur Stripe : ${err.message}`, 502);
  }
});

/** Webhook Stripe : source de vérité pour le statut du paiement. */
exports.handleWebhook = async (req, res) => {
  let event;
  try {
    event = stripeService.constructWebhookEvent(req.body, req.headers['stripe-signature']);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    const intent = event.data.object;
    const orderId = intent?.metadata?.orderId;
    // ignore les événements d'autres projets partageant le même compte Stripe
    if (intent?.metadata?.app === 'techleaf' && mongoose.isValidObjectId(orderId)) {
      if (event.type === 'payment_intent.succeeded') await markOrderPaid(orderId);
      if (event.type === 'payment_intent.payment_failed') await markOrderFailed(orderId);
    }
    res.json({ received: true });
  } catch (err) {
    console.error('Webhook processing failed', err);
    res.status(500).json({ message: 'Erreur de traitement du webhook' });
  }
};

/**
 * Filet de sécurité utilisé par la page de confirmation : interroge Stripe
 * directement si le webhook n'est pas encore arrivé.
 */
exports.verifyPayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId);
  if (!order || !canSeeOrder(req, order)) throw new AppError('Commande introuvable', 404);

  if (order.status === 'pending' && order.stripePaymentIntentId) {
    const intent = await stripeService.retrievePaymentIntent(order.stripePaymentIntentId);
    if (intent.status === 'succeeded') return res.json(await markOrderPaid(order._id));
    if (intent.status === 'canceled' || intent.status === 'requires_payment_method') {
      if (intent.last_payment_error) return res.json(await markOrderFailed(order._id));
    }
  }
  res.json(order);
});
