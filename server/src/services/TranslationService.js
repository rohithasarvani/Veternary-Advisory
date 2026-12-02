const fs = require('fs');
const path = require('path');
const { QueryTypes, DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Translation = require('../models/Translation');
const ApiError = require('../utils/ApiError');

const NON_LANG_COLUMNS = new Set(['key', 'category', 'created_at', 'updated_at', 'id']);

const STANDARD_LANGUAGE_LABELS = {
  en: 'English',
  te: 'తెలుగు',
  hi: 'हिन्दी',
  kn: 'ಕನ್ನಡ',
  ta: 'தமிழ்',
  mr: 'मराठी',
  bn: 'বাংলা',
  gu: 'ગુજરાતી',
  pa: 'ਪੰਜਾਬੀ',
  ml: 'മലയാളം',
  or: 'ଓଡ଼ିଆ',
  ur: 'اردو',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
};

class TranslationService {
  /**
   * Discovers all language columns currently existing in the MySQL 'translations' table.
   * Any column added via ALTER TABLE or via API automatically becomes an active language.
   */
  static async getLanguageColumns() {
    const queryInterface = sequelize.getQueryInterface();
    const tableDesc = await queryInterface.describeTable('translations');
    const allCols = Object.keys(tableDesc);
    return allCols.filter((col) => !NON_LANG_COLUMNS.has(col.toLowerCase()));
  }

  /**
   * Returns list of supported languages with their human-readable labels.
   */
  static async getLanguages() {
    const langCols = await this.getLanguageColumns();

    // Check if _meta_language_name row exists for custom labels
    const [metaRow] = await sequelize.query(
      "SELECT * FROM translations WHERE `key` = '_meta_language_name' LIMIT 1",
      { type: QueryTypes.SELECT }
    );

    return langCols.map((code) => {
      const lower = code.toLowerCase();
      const metaLabel = metaRow && metaRow[lower];
      const standardLabel = STANDARD_LANGUAGE_LABELS[lower];
      return {
        code: lower,
        label: metaLabel || standardLabel || code.toUpperCase(),
      };
    });
  }

  /**
   * Returns all translations grouped by language:
   * {
   *   languages: [{ code: 'en', label: 'English' }, ...],
   *   translations: {
   *     en: { appName: "Livestock Feed Optimizer", ... },
   *     te: { appName: "పశు దాణా ఆప్టిమైజర్", ... },
   *     [newLang]: { ... }
   *   }
   * }
   */
  static async getAllTranslations() {
    const languages = await this.getLanguages();
    const langCols = languages.map((l) => l.code);

    // Using raw SQL query ensures any dynamically added DB column is immediately retrieved
    const rows = await sequelize.query('SELECT * FROM translations', {
      type: QueryTypes.SELECT,
    });

    const translations = {};
    for (const code of langCols) {
      translations[code] = {};
    }

    for (const row of rows) {
      if (row.key === '_meta_language_name' || row.key.startsWith('_meta_')) {
        continue;
      }
      for (const code of langCols) {
        if (row[code] !== null && row[code] !== undefined) {
          translations[code][row.key] = row[code];
        }
      }
    }

    return {
      languages,
      translations,
    };
  }

  /**
   * Returns translations for a specific language (with fallback list of languages).
   */
  static async getTranslationsByLang(langCode) {
    const target = (langCode || 'en').toLowerCase();
    const languages = await this.getLanguages();
    const langCols = languages.map((l) => l.code);

    const activeLang = langCols.includes(target) ? target : 'en';

    const rows = await sequelize.query('SELECT * FROM translations', {
      type: QueryTypes.SELECT,
    });

    const dict = {};
    for (const row of rows) {
      if (row.key.startsWith('_meta_')) continue;
      if (row[activeLang] !== null && row[activeLang] !== undefined) {
        dict[row.key] = row[activeLang];
      }
    }

    return {
      lang: activeLang,
      languages,
      translations: dict,
    };
  }

  /**
   * Dynamically adds a new language column to the MySQL table 'translations'.
   * Scales automatically without requiring backend restart.
   */
  static async addLanguageColumn(code, label) {
    if (!code || typeof code !== 'string') {
      throw new ApiError(400, 'INVALID_CODE', 'Language code is required.');
    }

    const cleanCode = code.trim().toLowerCase();
    if (!/^[a-z]{2,5}(_[a-z0-9]+)?$/.test(cleanCode)) {
      throw new ApiError(
        400,
        'INVALID_CODE_FORMAT',
        'Language code must be 2-5 lowercase letters (e.g. "hi", "kn", "mr").'
      );
    }

    const currentCols = await this.getLanguageColumns();
    if (currentCols.includes(cleanCode)) {
      throw new ApiError(
        409,
        'LANGUAGE_ALREADY_EXISTS',
        `Language column '${cleanCode}' already exists in database.`
      );
    }

    const displayLabel = label?.trim() || STANDARD_LANGUAGE_LABELS[cleanCode] || cleanCode.toUpperCase();

    // 1. Add column to database table
    const queryInterface = sequelize.getQueryInterface();
    await queryInterface.addColumn('translations', cleanCode, {
      type: DataTypes.TEXT,
      allowNull: true,
    });

    // 2. Set label in _meta_language_name row
    const [metaExists] = await sequelize.query(
      "SELECT `key` FROM translations WHERE `key` = '_meta_language_name' LIMIT 1",
      { type: QueryTypes.SELECT }
    );

    if (metaExists) {
      await sequelize.query(
        `UPDATE translations SET \`${cleanCode}\` = :label WHERE \`key\` = '_meta_language_name'`,
        { replacements: { label: displayLabel } }
      );
    } else {
      await sequelize.query(
        `INSERT INTO translations (\`key\`, \`category\`, \`${cleanCode}\`, \`created_at\`, \`updated_at\`)
         VALUES ('_meta_language_name', 'meta', :label, NOW(), NOW())`,
        { replacements: { label: displayLabel } }
      );
    }

    return {
      success: true,
      message: `Language column '${cleanCode}' successfully added to database.`,
      language: {
        code: cleanCode,
        label: displayLabel,
      },
    };
  }

  /**
   * Updates an existing translation key with text for one or more languages.
   */
  static async updateTranslation(key, values, category) {
    if (!key) {
      throw new ApiError(400, 'KEY_REQUIRED', 'Translation key is required.');
    }

    const langCols = await this.getLanguageColumns();
    const updates = {};
    for (const col of langCols) {
      if (values[col] !== undefined) {
        updates[col] = values[col];
      }
    }

    if (category) {
      updates.category = category;
    }

    if (Object.keys(updates).length === 0) {
      throw new ApiError(400, 'NO_FIELDS', 'No valid language translations provided.');
    }

    const setClauses = Object.keys(updates)
      .map((col) => `\`${col}\` = :${col}`)
      .join(', ');

    await sequelize.query(
      `UPDATE translations SET ${setClauses}, \`updated_at\` = NOW() WHERE \`key\` = :key`,
      {
        replacements: { ...updates, key },
      }
    );

    const [updatedRow] = await sequelize.query(
      'SELECT * FROM translations WHERE `key` = :key',
      {
        replacements: { key },
        type: QueryTypes.SELECT,
      }
    );

    if (!updatedRow) {
      throw new ApiError(404, 'NOT_FOUND', `Translation key '${key}' not found.`);
    }

    this.exportTranslationsToJsonFile().catch(() => {});

    return updatedRow;
  }

  /**
   * Synchronizes current database translations to server/data/translations.json
   */
  static async exportTranslationsToJsonFile() {
    try {
      const data = await this.getAllTranslations();
      const targetPath = path.resolve(__dirname, '../../data/translations.json');
      fs.writeFileSync(targetPath, JSON.stringify({ success: true, ...data }, null, 2), 'utf-8');
      console.log('[translations] Synchronized translations to server/data/translations.json');
    } catch (err) {
      console.warn('[translations] Warning: Could not sync to data/translations.json:', err.message);
    }
  }

  /**
   * Creates a new translation key.
   */
  static async createTranslation(key, values, category = 'general') {
    if (!key || typeof key !== 'string') {
      throw new ApiError(400, 'KEY_REQUIRED', 'Translation key is required.');
    }

    const cleanKey = key.trim();
    const [existing] = await sequelize.query(
      'SELECT `key` FROM translations WHERE `key` = :key LIMIT 1',
      {
        replacements: { key: cleanKey },
        type: QueryTypes.SELECT,
      }
    );

    if (existing) {
      throw new ApiError(409, 'KEY_EXISTS', `Translation key '${cleanKey}' already exists.`);
    }

    const langCols = await this.getLanguageColumns();
    const cols = ['`key`', '`category`', '`created_at`', '`updated_at`'];
    const placeholders = [':key', ':category', 'NOW()', 'NOW()'];
    const replacements = { key: cleanKey, category: category || 'general' };

    for (const col of langCols) {
      if (values && values[col] !== undefined) {
        cols.push(`\`${col}\``);
        placeholders.push(`:${col}`);
        replacements[col] = values[col];
      }
    }

    await sequelize.query(
      `INSERT INTO translations (${cols.join(', ')}) VALUES (${placeholders.join(', ')})`,
      { replacements }
    );

    const [newRow] = await sequelize.query(
      'SELECT * FROM translations WHERE `key` = :key',
      {
        replacements: { key: cleanKey },
        type: QueryTypes.SELECT,
      }
    );

    this.exportTranslationsToJsonFile().catch(() => {});

    return newRow;
  }

  /**
   * Returns data for Admin Portal table view including statistics.
   */
  static async getAdminTable() {
    const languages = await this.getLanguages();
    const langCols = languages.map((l) => l.code);

    const rows = await sequelize.query(
      "SELECT * FROM translations WHERE `key` NOT LIKE '_meta_%' ORDER BY `category`, `key` ASC",
      { type: QueryTypes.SELECT }
    );

    const stats = {};
    for (const code of langCols) {
      const translatedCount = rows.filter(
        (r) => r[code] !== null && r[code] !== undefined && String(r[code]).trim() !== ''
      ).length;
      stats[code] = {
        total: rows.length,
        translated: translatedCount,
        percent: rows.length > 0 ? Math.round((translatedCount / rows.length) * 100) : 0,
      };
    }

    return {
      languages,
      stats,
      totalKeys: rows.length,
      rows,
    };
  }
}

module.exports = TranslationService;
