/** Une commande est visible par son propriétaire (compte ou panier anonyme) ou un admin. */
module.exports = function canSeeOrder(req, order) {
  if (req.user?.role === 'admin') return true;
  if (req.user && order.user && order.user.equals(req.user._id)) return true;
  const sessionId = req.header('x-cart-id');
  return Boolean(sessionId && order.sessionId === sessionId);
};
