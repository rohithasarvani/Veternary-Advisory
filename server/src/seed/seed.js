/**
 * Database initialization / seed helper.
 * When running with Docker Compose, the database is automatically initialized from docker/init.sql.
 * This helper provides fallback execution of docker/init.sql if tables are empty.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const ensureDatabase = require('../config/ensureDatabase');
const { initDb, sequelize, IcarRequirement } = require('../models');

const DEMO_USERS = [
  { mobile_number: '+919999900001', name: 'Admin', role: 'ADMIN', password: 'Admin@12345', state: 'Telangana', district: 'Hyderabad' },
  { mobile_number: '+919999900002', name: 'Veterinary Expert', role: 'VET_EXPERT', password: 'VetExpert@123', state: 'Telangana', district: 'Hyderabad' },
  { mobile_number: '+919999900003', name: 'Demo Farmer', role: 'FARMER', password: 'Farmer@123', state: 'Telangana', district: 'Karimnagar' },
];

async function syncTranslationsFromDataJson() {
  const translationsJsonPath = path.resolve(__dirname, '../../data/translations.json');
  if (!fs.existsSync(translationsJsonPath)) {
    return;
  }
  try {
    const raw = fs.readFileSync(translationsJsonPath, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.translations) return;

    const enMap = parsed.translations.en || {};
    const teMap = parsed.translations.te || {};
    const allKeys = Array.from(new Set([...Object.keys(enMap), ...Object.keys(teMap)]));

    for (const key of allKeys) {
      await sequelize.query(
        `INSERT INTO translations (\`key\`, \`category\`, \`en\`, \`te\`, \`created_at\`, \`updated_at\`)
         VALUES (:key, 'general', :en, :te, NOW(), NOW())
         ON DUPLICATE KEY UPDATE
           \`en\` = COALESCE(VALUES(\`en\`), \`en\`),
           \`te\` = COALESCE(VALUES(\`te\`), \`te\`),
           \`updated_at\` = NOW()`,
        {
          replacements: {
            key,
            en: enMap[key] || '',
            te: teMap[key] || '',
          },
        }
      );
    }
    console.log(`[seed] Synced ${allKeys.length} translations from server/data/translations.json into MySQL.`);
  } catch (err) {
    console.warn('[seed] Could not sync translations from data/translations.json:', err.message);
  }
}

async function seedIfEmpty() {
  try {
    const count = await IcarRequirement.count();
    if (count > 0) {
      console.log(`[seed] Database already initialized in Docker with ${count} ICAR baseline rows.`);
      await syncTranslationsFromDataJson();
      return;
    }
  } catch (err) {
    /* table might not exist yet */
  }

  const initSqlPath = path.resolve(__dirname, '../../../docker/init.sql');
  if (fs.existsSync(initSqlPath)) {
    console.log('[seed] Populating database from docker/init.sql...');
    const rawSql = fs.readFileSync(initSqlPath, 'utf-8');
    // Execute SQL dump
    await sequelize.query(rawSql);
    console.log('[seed] Database successfully initialized from docker/init.sql.');
  } else {
    console.log('[seed] No init.sql found; relying on Docker volume persistence.');
  }

  await syncTranslationsFromDataJson();
}

if (require.main === module) {
  ensureDatabase()
    .then(initDb)
    .then(seedIfEmpty)
    .then(() => process.exit(0))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}

module.exports = { seedIfEmpty, DEMO_USERS };
