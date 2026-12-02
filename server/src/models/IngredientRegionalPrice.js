const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Default (system-maintained) ingredient prices, INR per kg of fresh feed.
// state = NULL and district = NULL is the national default (SRS BR-05 fallback chain).
module.exports = sequelize.define(
  'IngredientRegionalPrice',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    ingredient_id: { type: DataTypes.INTEGER, allowNull: false },
    state: { type: DataTypes.STRING(100), allowNull: true },
    district: { type: DataTypes.STRING(100), allowNull: true },
    price_per_kg: { type: DataTypes.DECIMAL(8, 2), allowNull: false },
    currency: { type: DataTypes.STRING(5), allowNull: false, defaultValue: 'INR' },
    effective_date: { type: DataTypes.DATEONLY, allowNull: false },
    updated_by: { type: DataTypes.STRING(15), allowNull: true },
  },
  { tableName: 'ingredient_regional_prices', underscored: true }
);
