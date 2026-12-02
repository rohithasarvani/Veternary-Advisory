const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// ICAR (2024) requirement tables, stored row-for-row as supplied.
//  MAINTENANCE rows: key_value = body weight (kg), values are per animal per day.
//  MILK rows:        key_value = milk fat (%),     values are per kg of milk.
module.exports = sequelize.define(
  'IcarRequirement',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    animal_type: { type: DataTypes.ENUM('CATTLE', 'BUFFALO'), allowNull: false },
    row_type: { type: DataTypes.ENUM('MAINTENANCE', 'MILK'), allowNull: false },
    key_value: { type: DataTypes.DOUBLE, allowNull: false },
    dm_kg: { type: DataTypes.DOUBLE, allowNull: false },
    tdn_kg: { type: DataTypes.DOUBLE, allowNull: false },
    me_mcal: { type: DataTypes.DOUBLE, allowNull: false },
    cp_g: { type: DataTypes.DOUBLE, allowNull: false },
    mp_g: { type: DataTypes.DOUBLE, allowNull: false },
    rdp_g: { type: DataTypes.DOUBLE, allowNull: false },
    rup_g: { type: DataTypes.DOUBLE, allowNull: false },
    source: { type: DataTypes.STRING(255), allowNull: false, defaultValue: 'ICAR 2024' },
  },
  {
    tableName: 'icar_requirements',
    underscored: true,
    indexes: [{ unique: true, fields: ['animal_type', 'row_type', 'key_value'] }],
  }
);
