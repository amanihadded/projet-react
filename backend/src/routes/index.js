const express = require('express');
const { protect, optionalAuth, adminOnly } = require('../middleware/auth');
const products = require('../controllers/productController');
const cart = require('../controllers/cartController');
const payments = require('../controllers/paymentController');
const orders = require('../controllers/orderController');
const auth = require('../controllers/authController');
const images = require('../controllers/imageController');
const admin = require('../controllers/adminController');

const router = express.Router();

router.get('/health', (req, res) => res.json({ status: 'ok' }));

// Auth
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.get('/auth/me', protect, auth.me);

// Produits (lecture publique, écriture admin)
router.get('/products', products.listProducts);
router.get('/products/categories', products.getCategories);
router.get('/products/:id', products.getProduct);
router.post('/products', protect, adminOnly, products.createProduct);
router.put('/products/:id', protect, adminOnly, products.updateProduct);
router.delete('/products/:id', protect, adminOnly, products.deleteProduct);

// Panier (identifié par X-Cart-Id)
router.get('/cart', optionalAuth, cart.getCart);
router.post('/cart/items', optionalAuth, cart.addItem);
router.patch('/cart/items/:productId', optionalAuth, cart.updateItem);
router.delete('/cart/items/:productId', optionalAuth, cart.removeItem);
router.delete('/cart', optionalAuth, cart.clearCart);

// Paiement (le webhook est monté dans app.js car il exige le corps brut)
router.post('/payments/create-intent', optionalAuth, payments.createPaymentIntent);
router.post('/payments/verify/:orderId', optionalAuth, payments.verifyPayment);

// Commandes
router.get('/orders/mine', protect, orders.myOrders);
router.get('/orders/:id', optionalAuth, orders.getOrder);

// Images
router.get('/images/:id', images.getImage);
router.post('/images', protect, adminOnly, images.upload, images.uploadImage);

// Espace admin
router.get('/admin/stats', protect, adminOnly, admin.getStats);
router.get('/admin/users', protect, adminOnly, admin.listUsers);
router.get('/admin/orders', protect, adminOnly, orders.listOrders);
router.patch('/admin/orders/:id/status', protect, adminOnly, orders.updateStatus);

module.exports = router;
