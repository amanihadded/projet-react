const mongoose = require('mongoose');

const CATEGORIES = ['laptops', 'phones', 'audio', 'accessories', 'gaming', 'components'];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Le nom est obligatoire'], trim: true, maxlength: 120 },
    brand: { type: String, trim: true, default: '' },
    description: { type: String, required: [true, 'La description est obligatoire'], maxlength: 3000 },
    price: { type: Number, required: true, min: [0, 'Le prix doit être positif'] },
    category: { type: String, required: true, enum: { values: CATEGORIES, message: 'Catégorie invalide' } },
    stock: { type: Number, required: true, min: [0, 'Le stock ne peut pas être négatif'], default: 0 },
    image: { type: String, default: '' },
    rating: { type: Number, min: 0, max: 5, default: 4.5 },
    features: [{ type: String, trim: true }],
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', brand: 'text' });

module.exports = mongoose.model('Product', productSchema);
module.exports.CATEGORIES = CATEGORIES;
