const mongoose = require('mongoose');

const CART_TTL_DAYS = 7;

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, default: 1 },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    // Identifiant anonyme (UUID stocké côté client) — permet un panier sans compte
    sessionId: { type: String, required: true, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    items: [cartItemSchema],
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + CART_TTL_DAYS * 24 * 3600 * 1000),
    },
  },
  { timestamps: true }
);

// MongoDB supprime automatiquement les paniers expirés
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

cartSchema.methods.touch = function touch() {
  this.expiresAt = new Date(Date.now() + CART_TTL_DAYS * 24 * 3600 * 1000);
};

module.exports = mongoose.model('Cart', cartSchema);
