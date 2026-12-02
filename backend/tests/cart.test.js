const request = require('supertest');
const db = require('./setup');
const app = require('../src/app');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

const CART = { 'X-Cart-Id': 'test-cart-123456' };

describe('Panier', () => {
  it('exige un identifiant de panier', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.status).toBe(400);
  });

  it('renvoie un panier vide au départ', async () => {
    const res = await request(app).get('/api/cart').set(CART);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], count: 0, subtotal: 0 });
  });

  it('ajoute un article et cumule les quantités', async () => {
    const p = await db.createProduct({ price: 19.99 });
    await request(app).post('/api/cart/items').set(CART).send({ productId: p._id, quantity: 2 });
    const res = await request(app).post('/api/cart/items').set(CART).send({ productId: p._id, quantity: 1 });

    expect(res.status).toBe(201);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.count).toBe(3);
    expect(res.body.subtotal).toBe(59.97);
  });

  it('refuse une quantité supérieure au stock', async () => {
    const p = await db.createProduct({ stock: 2 });
    const res = await request(app).post('/api/cart/items').set(CART).send({ productId: p._id, quantity: 5 });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Stock insuffisant/);
  });

  it('refuse une quantité invalide', async () => {
    const p = await db.createProduct();
    const res = await request(app).post('/api/cart/items').set(CART).send({ productId: p._id, quantity: 0 });
    expect(res.status).toBe(400);
  });

  it('modifie la quantité puis supprime l’article', async () => {
    const p = await db.createProduct({ price: 10 });
    await request(app).post('/api/cart/items').set(CART).send({ productId: p._id });

    const updated = await request(app).patch(`/api/cart/items/${p._id}`).set(CART).send({ quantity: 4 });
    expect(updated.body.subtotal).toBe(40);

    const removed = await request(app).delete(`/api/cart/items/${p._id}`).set(CART);
    expect(removed.body.items).toHaveLength(0);
  });

  it('isole les paniers de sessions différentes', async () => {
    const p = await db.createProduct();
    await request(app).post('/api/cart/items').set(CART).send({ productId: p._id });
    const other = await request(app).get('/api/cart').set('X-Cart-Id', 'another-cart-999');
    expect(other.body.count).toBe(0);
  });
});
