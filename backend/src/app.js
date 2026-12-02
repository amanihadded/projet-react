const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');
const { handleWebhook } = require('./controllers/paymentController');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());

// les images servies par l'API sont affichées depuis le domaine du front
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: allowedOrigins, allowedHeaders: ['Content-Type', 'Authorization', 'X-Cart-Id'] }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Le webhook Stripe doit recevoir le corps BRUT pour vérifier la signature → avant express.json()
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), handleWebhook);

app.use(express.json({ limit: '1mb' }));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
