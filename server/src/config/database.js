const { Sequelize } = require('sequelize');

/**
 * Database configuration (SRS 2.4: MySQL 8.0 via Sequelize v6).
 *
 * All application data (users, ingredients and their nutrient values, prices, ICAR requirement
 * tables, saved feed plans, analytics) lives in the MySQL database named by DB_NAME.
 * Nothing is kept in files at runtime.
 */
const sequelize = new Sequelize(
  process.env.DB_NAME || 'feed_optimizer',
  process.env.DB_USER || 'feed',
  process.env.DB_PASSWORD || 'feedpass',
  {
    dialect: 'mysql',
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    timezone: '+00:00',
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    logging: false,
    define: { underscored: true },
  }
);

sequelize.dialectName = 'mysql';
module.exports = sequelize;
