const multer = require('multer');
const mongoose = require('mongoose');
const Image = require('../models/Image');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

exports.upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(new AppError('Format accepté : JPG, PNG, WEBP, GIF', 400)),
}).single('image');

exports.uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Aucun fichier reçu (champ "image")', 400);
  const image = await Image.create({
    data: req.file.buffer,
    contentType: req.file.mimetype,
    size: req.file.size,
    originalName: req.file.originalname,
  });
  res.status(201).json({ id: image._id, url: `/api/images/${image._id}` });
});

exports.getImage = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError('Image introuvable', 404);
  const image = await Image.findById(req.params.id);
  if (!image) throw new AppError('Image introuvable', 404);
  res.set('Content-Type', image.contentType);
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(image.data);
});
