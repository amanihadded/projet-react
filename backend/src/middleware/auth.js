const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

async function userFromRequest(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    return await User.findById(payload.id);
  } catch {
    return null;
  }
}

// Authentification obligatoire
const protect = asyncHandler(async (req, res, next) => {
  const user = await userFromRequest(req);
  if (!user) throw new AppError('Authentification requise', 401);
  req.user = user;
  next();
});

// Authentification facultative : renseigne req.user si un token valide est présent
const optionalAuth = asyncHandler(async (req, res, next) => {
  req.user = await userFromRequest(req);
  next();
});

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') return next(new AppError('Accès réservé aux administrateurs', 403));
  next();
}

module.exports = { protect, optionalAuth, adminOnly, signToken };
