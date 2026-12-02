const request = require('supertest');

// On remplace le SDK Stripe : aucun appel réseau pendant les tests
jest.mock('../src/services/stripeService', () => ({
  createPaymentIntent: jest.fn(),
  retrievePaymentIntent: jest.fn(),
  constructWebhookEvent: jest.fn(),
}));

const stripeService = require('../src/services/stripeService');
const db = require('./setup');
const app = require('../src/app');
const Order = require('../src/models/Order');
const Product = require('../src/models/Product');
const Cart = require('../src/models/Cart');

beforeAll(db.connect);
afterEach(async () => {
  jest.clearAllMocks();
  await db.clear();
});
afterAll(db.close);

const CART = { 'X-Cart-Id': 'pay-cart-123456' };
const checkout = {
  email: 'client@test.dev',
  shipping: { fullName: 'Sami Ben Ali', address: '1 rue de Marseille', city: 'Tunis', postalCode: '1000' },
};

process.env.CURRENCY = 'tnd';
process.env.STRIPE_CURRENCY = 'eur';
process.env.TND_TO_STRIPE_RATE = '0.3';

async function fillCart(price = 50, quantity = 2, stock = 10) {
  const product = await db.createProduct({ price, stock });
  await request(app).post('/api/cart/items').set(CART).send({ productId: product._id, quantity });
  return product;
}

describe('POST /api/payments/create-intent', () => {
  it('crée une commande pending (en DT) et un PaymentIntent converti en EUR', async () => {
    await fillCart(50, 2); // 2 × 50 DT = 100 DT
    stripeService.createPaymentIntent.mockResolvedValue({ id: 'pi_123', client_secret: 'pi_123_secret' });

    const res = await request(app).post('/api/payments/create-intent').set(CART).send(checkout);

    expect(res.status).toBe(201);
    expect(res.body.clientSecret).toBe('pi_123_secret');
    // 100 DT × 0.3 = 30 EUR débités par Stripe
    expect(stripeService.createPaymentIntent).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 30, currency: 'eur', metadata: expect.objectContaining({ app: 'techleaf' }) })
    );

    const order = await Order.findById(res.body.orderId);
    expect(order.status).toBe('pending');
    expect(order.totalAmount).toBe(100);
    expect(order.currency).toBe('tnd');
    expect(order.chargedAmount).toBe(30);
    expect(order.stripePaymentIntentId).toBe('pi_123');
  });

  it('refuse un panier vide', async () => {
    const res = await request(app).post('/api/payments/create-intent').set(CART).send(checkout);
    expect(res.status).toBe(400);
    expect(stripeService.createPaymentIntent).not.toHaveBeenCalled();
  });

  it('refuse une adresse incomplète', async () => {
    await fillCart();
    const res = await request(app)
      .post('/api/payments/create-intent')
      .set(CART)
      .send({ email: 'a@b.co', shipping: { fullName: 'X' } });
    expect(res.status).toBe(400);
  });

  it('marque la commande "failed" si Stripe échoue', async () => {
    await fillCart();
    stripeService.createPaymentIntent.mockRejectedValue(new Error('card network down'));
    const res = await request(app).post('/api/payments/create-intent').set(CART).send(checkout);
    expect(res.status).toBe(502);
    expect(await Order.findOne({ status: 'failed' })).not.toBeNull();
  });
});

describe('POST /api/payments/webhook', () => {
  async function pendingOrder() {
    const product = await fillCart(30, 3, 10);
    stripeService.createPaymentIntent.mockResolvedValue({ id: 'pi_w', client_secret: 's' });
    const res = await request(app).post('/api/payments/create-intent').set(CART).send(checkout);
    return { product, orderId: res.body.orderId };
  }

  it('rejette une signature invalide', async () => {
    stripeService.constructWebhookEvent.mockImplementation(() => {
      throw new Error('bad signature');
    });
    const res = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .send('{}');
    expect(res.status).toBe(400);
  });

  it('payment_intent.succeeded → commande payée, stock décrémenté, panier vidé', async () => {
    const { product, orderId } = await pendingOrder();
    const event = { type: 'payment_intent.succeeded', data: { object: { metadata: { app: 'techleaf', orderId } } } };
    stripeService.constructWebhookEvent.mockReturnValue(event);

    const send = () =>
      request(app).post('/api/payments/webhook').set('stripe-signature', 'sig').set('Content-Type', 'application/json').send('{}');

    expect((await send()).status).toBe(200);
    await send(); // un 2e envoi ne doit pas décrémenter deux fois (idempotence)

    expect((await Order.findById(orderId)).status).toBe('paid');
    expect((await Product.findById(product._id)).stock).toBe(7);
    expect((await Cart.findOne({ sessionId: CART['X-Cart-Id'] })).items).toHaveLength(0);
  });

  it('payment_intent.payment_failed → commande failed', async () => {
    const { orderId } = await pendingOrder();
    stripeService.constructWebhookEvent.mockReturnValue({
      type: 'payment_intent.payment_failed',
      data: { object: { metadata: { app: 'techleaf', orderId } } },
    });
    await request(app).post('/api/payments/webhook').set('Content-Type', 'application/json').send('{}');
    expect((await Order.findById(orderId)).status).toBe('failed');
  });

  it('ignore les événements d’un autre projet du même compte Stripe', async () => {
    stripeService.constructWebhookEvent.mockReturnValue({
      type: 'payment_intent.succeeded',
      data: { object: { metadata: { orderId: 'cmd-42-autre-projet' } } },
    });
    const res = await request(app).post('/api/payments/webhook').set('Content-Type', 'application/json').send('{}');
    expect(res.status).toBe(200);
  });
});

describe('POST /api/payments/verify/:orderId', () => {
  it('synchronise le statut avec Stripe si le webhook n’est pas arrivé', async () => {
    await fillCart();
    stripeService.createPaymentIntent.mockResolvedValue({ id: 'pi_v', client_secret: 's' });
    const { body } = await request(app).post('/api/payments/create-intent').set(CART).send(checkout);
    stripeService.retrievePaymentIntent.mockResolvedValue({ status: 'succeeded' });

    const res = await request(app).post(`/api/payments/verify/${body.orderId}`).set(CART);
    expect(res.body.status).toBe('paid');
  });

  it('cache la commande à un autre panier', async () => {
    await fillCart();
    stripeService.createPaymentIntent.mockResolvedValue({ id: 'pi_x', client_secret: 's' });
    const { body } = await request(app).post('/api/payments/create-intent').set(CART).send(checkout);
    const res = await request(app).post(`/api/payments/verify/${body.orderId}`).set('X-Cart-Id', 'someone-else-123');
    expect(res.status).toBe(404);
  });
});
