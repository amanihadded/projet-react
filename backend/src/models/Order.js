const mongoose = require('mongoose');

const ORDER_STATUSES = ['pending', 'paid', 'failed', 'shipped', 'delivered', 'cancelled'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 }, // prix figé au moment de la commande
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    sessionId: { type: String, default: null },
    email: { type: String, required: true, lowercase: true, trim: true },
    shipping: {
      fullName: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      postalCode: { type: String, required: true },
      phone: { type: String, default: '' },
      country: { type: String, default: 'TN' },
    },
    items: { type: [orderItemSchema], validate: [(v) => v.length > 0, 'La commande est vide'] },
    totalAmount: { type: Number, required: true, min: 0 }, // en dinars (TND)
    currency: { type: String, default: 'tnd' },
    // montant réellement débité par Stripe (le TND n'est pas supporté par Stripe)
    chargedAmount: Number,
    chargedCurrency: String,
    stripePaymentIntentId: { type: String, index: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    paidAt: Date,
    stockDecremented: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
