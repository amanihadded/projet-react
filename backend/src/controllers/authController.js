const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../middleware/auth');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw new AppError('Nom, email et mot de passe requis', 400);
  // le rôle n'est jamais accepté depuis le client
  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user), user });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Email et mot de passe requis', 400);
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new AppError('Identifiants incorrects', 401);
  res.json({ token: signToken(user), user });
});

exports.me = (req, res) => res.json(req.user);
