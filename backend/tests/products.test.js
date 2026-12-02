const request = require('supertest');
const db = require('./setup');
const app = require('../src/app');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

describe('GET /api/products', () => {
  it('liste les produits avec pagination', async () => {
    await db.createProduct({ name: 'A' });
    await db.createProduct({ name: 'B', category: 'audio' });

    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.total).toBe(2);
  });

  it('filtre par catégorie et recherche', async () => {
    await db.createProduct({ name: 'Casque Pro', category: 'audio' });
    await db.createProduct({ name: 'Laptop', category: 'laptops' });

    const byCat = await request(app).get('/api/products?category=audio');
    expect(byCat.body.items.map((p) => p.name)).toEqual(['Casque Pro']);

    const bySearch = await request(app).get('/api/products?search=lapt');
    expect(bySearch.body.items.map((p) => p.name)).toEqual(['Laptop']);
  });

  it('trie par prix croissant', async () => {
    await db.createProduct({ name: 'Cher', price: 900 });
    await db.createProduct({ name: 'Pas cher', price: 10 });
    const res = await request(app).get('/api/products?sort=price-asc');
    expect(res.body.items[0].name).toBe('Pas cher');
  });
});

describe('GET /api/products/:id', () => {
  it('renvoie 404 pour un produit inexistant', async () => {
    const res = await request(app).get('/api/products/64b000000000000000000000');
    expect(res.status).toBe(404);
  });

  it('renvoie 400 pour un id mal formé', async () => {
    const res = await request(app).get('/api/products/abc');
    expect(res.status).toBe(400);
  });
});

describe('Administration des produits', () => {
  it('refuse la création sans token', async () => {
    const res = await request(app).post('/api/products').send(db.productData());
    expect(res.status).toBe(401);
  });

  it('refuse la création pour un simple utilisateur', async () => {
    const token = await db.userToken();
    const res = await request(app).post('/api/products').set('Authorization', `Bearer ${token}`).send(db.productData());
    expect(res.status).toBe(403);
  });

  it('permet à un admin de créer, modifier et supprimer', async () => {
    const token = await db.adminToken();
    const auth = { Authorization: `Bearer ${token}` };

    const created = await request(app).post('/api/products').set(auth).send(db.productData());
    expect(created.status).toBe(201);

    const updated = await request(app).put(`/api/products/${created.body._id}`).set(auth).send({ price: 150 });
    expect(updated.body.price).toBe(150);

    const deleted = await request(app).delete(`/api/products/${created.body._id}`).set(auth);
    expect(deleted.status).toBe(204);
  });

  it('valide les données (prix négatif)', async () => {
    const token = await db.adminToken();
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send(db.productData({ price: -5 }));
    expect(res.status).toBe(400);
    expect(res.body.details.price).toBeDefined();
  });
});
