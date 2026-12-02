const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

const PAID = ['paid', 'shipped', 'delivered'];
// le CA n'additionne que les commandes dans la devise de la boutique (pas de mélange DT / €)
const paidInShopCurrency = () => ({ status: { $in: PAID }, currency: process.env.CURRENCY || 'tnd' });

exports.getStats = asyncHandler(async (req, res) => {
  // Jours calculés en UTC, comme $dateToString de MongoDB (sinon décalage d'un jour)
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 6);

  const [products, users, ordersByStatus, revenueAgg, daily, lowStock, recentOrders] = await Promise.all([
    Product.countDocuments(),
    User.countDocuments(),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: paidInShopCurrency() }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
    Order.aggregate([
      { $match: { ...paidInShopCurrency(), createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
    ]),
    Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).limit(8).select('name stock image'),
    Order.find().sort({ createdAt: -1 }).limit(6).select('email totalAmount currency status createdAt'),
  ]);

  // une entrée par jour, y compris les jours sans vente
  const byDay = Object.fromEntries(daily.map((d) => [d._id, d]));
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(since);
    d.setUTCDate(d.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    return { date: key, revenue: byDay[key]?.revenue || 0, orders: byDay[key]?.orders || 0 };
  });

  const statusCounts = Object.fromEntries(ordersByStatus.map((s) => [s._id, s.count]));
  res.json({
    products,
    users,
    orders: Object.values(statusCounts).reduce((a, b) => a + b, 0),
    statusCounts,
    revenue: Math.round((revenueAgg[0]?.total || 0) * 1000) / 1000,
    last7Days,
    lowStock,
    recentOrders,
  });
});

exports.listUsers = asyncHandler(async (req, res) => {
  res.json(await User.find().sort({ createdAt: -1 }).limit(200));
});
