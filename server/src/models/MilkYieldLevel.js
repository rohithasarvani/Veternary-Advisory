const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Low / Medium / High categorisation of the farmer-entered actual milk yield, plus the
// share of concentrate (as % of ration dry matter) allowed for that level.
// Placeholder values pending vet confirmation (see data/nutrition_settings.json).
module.exports = sequelize.define(
  'MilkYieldLevel',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    animal_type: { type: DataTypes.ENUM('CATTLE', 'BUFFALO'), allowNull: false },
    level: { type: DataTypes.ENUM('LOW', 'MEDIUM', 'HIGH'), allowNull: false },
    min_l: { type: DataTypes.DOUBLE, allowNull: false },
    max_l: { type: DataTypes.DOUBLE, allowNull: true },
    concentrate_min_pct: { type: DataTypes.DOUBLE, allowNull: false },
    concentrate_max_pct: { type: DataTypes.DOUBLE, allowNull: false },
  },
  {
    tableName: 'milk_yield_levels',
    underscored: true,
    indexes: [{ unique: true, fields: ['animal_type', 'level'] }],
  }
);
