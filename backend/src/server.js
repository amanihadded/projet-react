require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`🚀 API démarrée sur http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('Impossible de démarrer :', err.message);
    process.exit(1);
  });
