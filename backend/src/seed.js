require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const User = require('./models/User');
const products = require('./seedData');

async function seed() {
  await connectDB();

  await Product.deleteMany({});
  await Product.insertMany(products);
  console.log(`🌱 ${products.length} produits insérés`);

  const email = process.env.ADMIN_EMAIL || 'admin@techshop.dev';
  const password = process.env.ADMIN_PASSWORD || 'Admin123!';
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = 'admin';
    existing.password = password;
    await existing.save();
  } else {
    await User.create({ name: 'Administrateur', email, password, role: 'admin' });
  }
  console.log(`👤 Admin : ${email} / ${password}`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
