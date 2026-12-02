/**
 * Mode démo : démarre l'API avec une base MongoDB en mémoire pré-remplie.
 * Pratique pour tester sans compte Atlas : `npm run dev:memory -w backend`
 */
require('dotenv').config();
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('./app');
const Product = require('./models/Product');
const User = require('./models/User');
const products = require('./seedData');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'demo-secret';

(async () => {
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Product.insertMany(products);
  const email = process.env.ADMIN_EMAIL || 'admin@techshop.dev';
  const password = process.env.ADMIN_PASSWORD || 'Admin123!';
  await User.create({ name: 'Administrateur', email, password, role: 'admin' });

  const port = process.env.PORT || 5000;
  app.listen(port, () => {
    console.log(`🧪 API démo (MongoDB en mémoire) sur http://localhost:${port}`);
    console.log(`👤 Admin : ${email} / ${password}`);
  });
})();
