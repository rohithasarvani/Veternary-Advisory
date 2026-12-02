require('dotenv').config();
const app = require('./app');
const ensureDatabase = require('./config/ensureDatabase');
const { initDb } = require('./models');
const { seedIfEmpty } = require('./seed/seed');

const PORT = process.env.PORT || 4000;

async function start() {
  await ensureDatabase();
  await initDb();
  await seedIfEmpty();
  app.listen(PORT, () => {
    console.log(`Livestock Feed Optimizer API listening on http://localhost:${PORT}`);
    console.log(`Swagger UI: http://localhost:${PORT}/api/docs`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
