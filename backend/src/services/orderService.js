const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');

/**
 * Passe une commande en "paid" de façon idempotente (le webhook peut être reçu plusieurs fois),
 * décrémente les stocks et vide le panier associé.
 */
async function markOrderPaid(orderId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: { $in: ['pending', 'failed'] } },
    { status: 'paid', paidAt: new Date() },
    { new: true }
  );
  if (!order) return Order.findById(orderId); // déjà traitée

  if (!order.stockDecremented) {
    for (const item of order.items) {
      const updated = await Product.updateOne(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
      if (updated.modifiedCount === 0) await Product.updateOne({ _id: item.product }, { stock: 0 });
    }
    order.stockDecremented = true;
    await order.save();
  }

  if (order.sessionId) await Cart.updateOne({ sessionId: order.sessionId }, { items: [] });
  return order;
}

async function markOrderFailed(orderId) {
  return Order.findOneAndUpdate({ _id: orderId, status: 'pending' }, { status: 'failed' }, { new: true });
}

module.exports = { markOrderPaid, markOrderFailed };
