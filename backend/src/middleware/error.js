const multer = require('multer');

function notFound(req, res) {
  res.status(404).json({ message: `Route introuvable : ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Erreur serveur';
  let details;

  if (err.name === 'ValidationError') {
    status = 400;
    details = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    message = 'Données invalides';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Identifiant invalide : ${err.value}`;
  } else if (err.code === 11000) {
    status = 409;
    message = `Valeur déjà utilisée : ${Object.keys(err.keyValue || {}).join(', ')}`;
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image trop lourde (5 Mo max.)' : err.message;
  }

  if (status >= 500 && process.env.NODE_ENV !== 'test') console.error(err);
  res.status(status).json({ message, ...(details && { details }) });
}

module.exports = { notFound, errorHandler };
