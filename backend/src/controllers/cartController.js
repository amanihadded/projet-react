const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/** Le panier est identifié par l'en-tête X-Cart-Id (UUID généré par le front). */
function getSessionId(req) {
  const id = req.header('x-cart-id');
  if (!id || id.length < 8 || id.length > 100) throw new AppError('En-tête X-Cart-Id manquant ou invalide', 400);
  return id;
}

async function findOrCreateCart(req) {
  const sessionId = getSessionId(req);
  let cart = await Cart.findOne({ sessionId });
  if (!cart) cart = new Cart({ sessionId, items: [] });
  if (req.user && !cart.user) cart.user = req.user._id;
  return cart;
}

/** Formate le panier : produits peuplés, articles orphelins retirés, sous-total calculé. */
async function serialize(cart) {
  await cart.populate('items.product');
  const items = cart.items.filter((i) => i.product); // produit supprimé entre-temps
  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  return {
    sessionId: cart.sessionId,
    items: items.map((i) => ({ product: i.product, quantity: i.quantity })),
    count: items.reduce((n, i) => n + i.quantity, 0),
    subtotal: Math.round(subtotal * 1000) / 1000, // dinars : 3 décimales (millimes)
  };
}

function parseQuantity(value) {
  const q = Number(value);
  if (!Number.isInteger(q) || q < 1 || q > 99) throw new AppError('Quantité invalide (1 à 99)', 400);
  return q;
}

async function findProduct(productId) {
  if (!mongoose.isValidObjectId(productId)) throw new AppError('Identifiant produit invalide', 400);
  const product = await Product.findById(productId);
  if (!product) throw new AppError('Produit introuvable', 404);
  return product;
}

exports.getCart = asyncHandler(async (req, res) => {
  const cart = await findOrCreateCart(req);
  res.json(await serialize(cart));
});

exports.addItem = asyncHandler(async (req, res) => {
  const quantity = parseQuantity(req.body.quantity ?? 1);
  const product = await findProduct(req.body.productId);
  const cart = await findOrCreateCart(req);

  const existing = cart.items.find((i) => i.product.equals(product._id));
  const newQty = (existing?.quantity || 0) + quantity;
  if (newQty > product.stock) throw new AppError(`Stock insuffisant (${product.stock} disponible(s))`, 400);

  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: product._id, quantity });

  cart.touch();
  await cart.save();
  res.status(201).json(await serialize(cart));
});

exports.updateItem = asyncHandler(async (req, res) => {
  const quantity = parseQuantity(req.body.quantity);
  const product = await findProduct(req.params.productId);
  const cart = await findOrCreateCart(req);

  const item = cart.items.find((i) => i.product.equals(product._id));
  if (!item) throw new AppError('Article absent du panier', 404);
  if (quantity > product.stock) throw new AppError(`Stock insuffisant (${product.stock} disponible(s))`, 400);

  item.quantity = quantity;
  cart.touch();
  await cart.save();
  res.json(await serialize(cart));
});

exports.removeItem = asyncHandler(async (req, res) => {
  const cart = await findOrCreateCart(req);
  cart.items = cart.items.filter((i) => i.product.toString() !== req.params.productId);
  await cart.save();
  res.json(await serialize(cart));
});

exports.clearCart = asyncHandler(async (req, res) => {
  const cart = await findOrCreateCart(req);
  cart.items = [];
  await cart.save();
  res.json(await serialize(cart));
});

exports.getSessionId = getSessionId;
