const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// One ingredient line of a feed plan. Quantities are fresh (as-fed) kg.
module.exports = sequelize.define(
  'FeedPlanItem',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    feed_plan_id: { type: DataTypes.INTEGER, allowNull: false },
    ingredient_id: { type: DataTypes.INTEGER, allowNull: false },
    ingredient_name: { type: DataTypes.STRING(150), allowNull: false },
    category: { type: DataTypes.STRING(30), allowNull: true },
    quantity_per_feed_kg: { type: DataTypes.DECIMAL(8, 3), allowNull: false },
    quantity_per_day_kg: { type: DataTypes.DECIMAL(8, 3), allowNull: false },
    total_quantity_kg: { type: DataTypes.DECIMAL(10, 3), allowNull: false },
    dm_per_day_kg: { type: DataTypes.DOUBLE, allowNull: false },
    is_from_stock: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    stock_available_kg: { type: DataTypes.DECIMAL(10, 3), allowNull: true },
    price_per_kg: { type: DataTypes.DECIMAL(8, 2), allowNull: true },
    cost_per_day: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    item_cost: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    tdn_contribution_kg: { type: DataTypes.DOUBLE, allowNull: false },
    protein_contribution_g: { type: DataTypes.DOUBLE, allowNull: false },
    calcium_contribution_g: { type: DataTypes.DOUBLE, allowNull: false },
    phosphorus_contribution_g: { type: DataTypes.DOUBLE, allowNull: false },
  },
  { tableName: 'feed_plan_items', underscored: true }
);
