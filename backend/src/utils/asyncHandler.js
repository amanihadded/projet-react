// Transmet les erreurs des contrôleurs async au middleware d'erreurs (Express 4)
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
