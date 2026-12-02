const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Level of ingestion (feed intake level) reported by the farmer. requirement_factor scales the
// ICAR requirements. 1.0 = no adjustment. No vet-supplied factors exist yet, so all are 1.0.
module.exports = sequelize.define(
  'IngestionLevel',
  {
    level: { type: DataTypes.ENUM('LOW', 'MEDIUM', 'HIGH'), primaryKey: true },
    requirement_factor: { type: DataTypes.DOUBLE, allowNull: false, defaultValue: 1.0 },
    note: { type: DataTypes.STRING(255), allowNull: true },
  },
  { tableName: 'ingestion_levels', underscored: true }
);
