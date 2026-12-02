const mongoose = require('mongoose');

// Les images sont stockées dans MongoDB : elles survivent aux redéploiements
// (le disque de Render/Railway est éphémère).
const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
    size: Number,
    originalName: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Image', imageSchema);
