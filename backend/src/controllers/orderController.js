const Order = require('../models/Order');
const { ORDER_STATUSES } = require('../models/Order');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const canSee = require('../utils/orderAccess');

exports.getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order || !canSee(req, order)) throw new AppError('Commande introuvable', 404);
  res.json(order);
});

exports.myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
});

// ----- Admin -----

exports.listOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(200).populate('user', 'name email');
  res.json(orders);
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!ORDER_STATUSES.includes(status)) throw new AppError('Statut invalide', 400);
  const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!order) throw new AppError('Commande introuvable', 404);
  res.json(order);
});
