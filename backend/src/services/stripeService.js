const Stripe = require('stripe');
const AppError = require('../utils/AppError');

let client = null;

function getStripe() {
  if (!client) {
    if (!process.env.STRIPE_SECRET_KEY) throw new AppError('Stripe n’est pas configuré (STRIPE_SECRET_KEY)', 500);
    client = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return client;
}

/** Stripe travaille en plus petite unité monétaire (centimes). */
function toMinorUnits(amount) {
  return Math.round(amount * 100);
}

async function createPaymentIntent({ amount, currency, metadata, email }) {
  return getStripe().paymentIntents.create({
    amount: toMinorUnits(amount),
    currency,
    metadata,
    receipt_email: email,
    automatic_payment_methods: { enabled: true },
  });
}

async function retrievePaymentIntent(id) {
  return getStripe().paymentIntents.retrieve(id);
}

/** Vérifie la signature du webhook : seul Stripe peut appeler cette route avec succès. */
function constructWebhookEvent(rawBody, signature) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new AppError('STRIPE_WEBHOOK_SECRET manquant', 500);
  return getStripe().webhooks.constructEvent(rawBody, signature, secret);
}

module.exports = { createPaymentIntent, retrievePaymentIntent, constructWebhookEvent, toMinorUnits };
