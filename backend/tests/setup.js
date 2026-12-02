const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Product = require('../src/models/Product');
const User = require('../src/models/User');
const { signToken } = require('../src/middleware/auth');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';

let mongo;

async function connect() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}

async function clear() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

async function close() {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

function productData(overrides = {}) {
  return {
    name: 'Test Laptop',
    description: 'Un ordinateur de test',
    price: 100,
    category: 'laptops',
    stock: 10,
    ...overrides,
  };
}

async function createProduct(overrides) {
  return Product.create(productData(overrides));
}

async function adminToken() {
  const admin = await User.create({ name: 'Admin', email: `admin${Date.now()}@t.dev`, password: 'secret123', role: 'admin' });
  return signToken(admin);
}

async function userToken() {
  const user = await User.create({ name: 'User', email: `user${Date.now()}@t.dev`, password: 'secret123' });
  return signToken(user);
}

module.exports = { connect, clear, close, productData, createProduct, adminToken, userToken };
