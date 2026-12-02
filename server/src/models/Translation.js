const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

/**
 * Translation Model (Database-backed I18n)
 *
 * Each row corresponds to a translation key.
 * Language columns (e.g., 'en', 'te') store translated text for that language.
 * Adding a new column to the 'translations' table (via SQL ALTER TABLE or the Admin API)
 * dynamically registers a new scalable language across the entire application.
 */
const Translation = sequelize.define(
  'Translation',
  {
    key: {
      type: DataTypes.STRING(150),
      primaryKey: true,
      allowNull: false,
    },
    category: {
      type: DataTypes.STRING(50),
      allowNull: true,
      defaultValue: 'general',
    },
    en: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    te: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'translations',
    timestamps: true,
    underscored: true,
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
  }
);

module.exports = Translation;
