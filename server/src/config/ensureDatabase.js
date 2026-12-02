// Creates the MySQL database if it does not exist yet (Sequelize cannot do this itself).
const mysql = require('mysql2/promise');

async function ensureDatabase() {
  const name = process.env.DB_NAME || 'feed_optimizer';
  if (!/^[A-Za-z0-9_]+$/.test(name)) throw new Error('DB_NAME may only contain letters, digits and underscores.');
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'feed',
    password: process.env.DB_PASSWORD || 'feedpass',
  });
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } finally {
    await conn.end();
  }
}

module.exports = ensureDatabase;
