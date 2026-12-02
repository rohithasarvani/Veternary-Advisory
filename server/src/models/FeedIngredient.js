const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Nutrient values come from the vet-supplied "Nutritive Value of Feeds and fodders" table.
// CP, TDN, Ca and P are percentages of dry matter. All nutrient columns are DOUBLE (NFR-18).
module.exports = sequelize.define(
  'FeedIngredient',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(150), allowNull: false, unique: true },
    category: {
      type: DataTypes.ENUM('GREEN_FODDER', 'DRY_FODDER', 'LEGUME_GREEN_FODDER', 'CONCENTRATE'),
      allowNull: false,
    },
    dry_matter_pct: { type: DataTypes.DOUBLE, allowNull: false },
    crude_protein_pct: { type: DataTypes.DOUBLE, allowNull: false },
    tdn_pct: { type: DataTypes.DOUBLE, allowNull: false },
    calcium_pct: { type: DataTypes.DOUBLE, allowNull: false },
    phosphorus_pct: { type: DataTypes.DOUBLE, allowNull: false },
    max_inclusion_pct: { type: DataTypes.DOUBLE, allowNull: false },
    source_note: { type: DataTypes.TEXT, allowNull: true },
    source: { type: DataTypes.STRING(255), allowNull: false, defaultValue: 'Vet-supplied feed table' },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    created_by: { type: DataTypes.STRING(15), allowNull: true },
    updated_by: { type: DataTypes.STRING(15), allowNull: true },
  },
  { tableName: 'feed_ingredients', underscored: true }
);
