const request = require('supertest');
const db = require('./setup');
const app = require('../src/app');
const Order = require('../src/models/Order');

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

describe('Authentification', () => {
  const user = { name: 'Amani', email: 'amani@test.dev', password: 'secret123' };

  it('inscrit puis connecte un utilisateur', async () => {
    const reg = await request(app).post('/api/auth/register').send(user);
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeDefined();
    expect(reg.body.user.password).toBeUndefined();
    expect(reg.body.user.role).toBe('user');

    const login = await request(app).post('/api/auth/login').send({ email: user.email, password: user.password });
    expect(login.status).toBe(200);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.body.email).toBe(user.email);
  });

  it('ignore un rôle envoyé par le client', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...user, role: 'admin' });
    expect(res.body.user.role).toBe('user');
  });

  it('refuse un mauvais mot de passe', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong' });
    expect(res.status).toBe(401);
  });

  it('refuse un email déjà utilisé', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(409);
  });
});

describe('Espace admin', () => {
  it('renvoie les statistiques à un admin', async () => {
    await db.createProduct({ stock: 2 });
    const token = await db.adminToken();
    const res = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.products).toBe(1);
    expect(res.body.last7Days).toHaveLength(7);
    expect(res.body.lowStock).toHaveLength(1);
  });

  it('compte les ventes du jour dans le graphique des 7 jours', async () => {
    const p = await db.createProduct();
    await Order.create({
      email: 'c@t.tn',
      shipping: { fullName: 'C', address: 'A', city: 'Tunis', postalCode: '1000' },
      items: [{ product: p._id, name: p.name, price: 120, quantity: 1 }],
      totalAmount: 120,
      status: 'paid',
    });
    const token = await db.adminToken();
    const res = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${token}`);
    expect(res.body.revenue).toBe(120);
    expect(res.body.last7Days[6]).toMatchObject({ revenue: 120, orders: 1 });
  });

  it('bloque les statistiques pour un utilisateur', async () => {
    const token = await db.userToken();
    const res = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('upload une image puis la sert', async () => {
    const token = await db.adminToken();
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      'base64'
    );
    const up = await request(app)
      .post('/api/images')
      .set('Authorization', `Bearer ${token}`)
      .attach('image', png, { filename: 'pixel.png', contentType: 'image/png' });
    expect(up.status).toBe(201);

    const img = await request(app).get(up.body.url);
    expect(img.status).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
  });

  it('refuse un fichier qui n’est pas une image', async () => {
    const token = await db.adminToken();
    const res = await request(app)
      .post('/api/images')
      .set('Authorization', `Bearer ${token}`)
      .attach('image', Buffer.from('hello'), { filename: 'a.txt', contentType: 'text/plain' });
    expect(res.status).toBe(400);
  });
});
