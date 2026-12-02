const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// A saved feed plan. Animal data is an embedded snapshot (SRS BR-01: no animals table).
// Money columns are DECIMAL (NFR-17); nutrient columns are DOUBLE (NFR-18).
module.exports = sequelize.define(
  'FeedPlan',
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_mobile: { type: DataTypes.STRING(15), allowNull: true },
    plan_name: { type: DataTypes.STRING(200), allowNull: true },

    // Animal snapshot (farmer inputs)
    animal_type: { type: DataTypes.ENUM('CATTLE', 'BUFFALO'), allowNull: false },
    breed_name: { type: DataTypes.STRING(100), allowNull: false },
    body_weight_kg: { type: DataTypes.DOUBLE, allowNull: false },
    lactation_stage: { type: DataTypes.ENUM('EARLY', 'MID', 'LATE', 'DRY'), allowNull: false },
    actual_milk_yield_l: { type: DataTypes.DOUBLE, allowNull: false },
    milk_yield_level: { type: DataTypes.ENUM('LOW', 'MEDIUM', 'HIGH'), allowNull: false },
    milk_fat_pct: { type: DataTypes.DOUBLE, allowNull: false },

    // Requirement snapshot (ICAR 2024, per day)
    daily_dm_kg: { type: DataTypes.DOUBLE, allowNull: false },
    daily_tdn_kg: { type: DataTypes.DOUBLE, allowNull: false },
    daily_me_mcal: { type: DataTypes.DOUBLE, allowNull: false },
    daily_cp_g: { type: DataTypes.DOUBLE, allowNull: false },
    daily_mp_g: { type: DataTypes.DOUBLE, allowNull: false },
    daily_rdp_g: { type: DataTypes.DOUBLE, allowNull: false },
    daily_rup_g: { type: DataTypes.DOUBLE, allowNull: false },
    daily_calcium_g: { type: DataTypes.DOUBLE, allowNull: true },
    daily_phosphorus_g: { type: DataTypes.DOUBLE, allowNull: true },

    // Optimizer outcome
    optimizer_type: { type: DataTypes.ENUM('QUANTITY', 'COST', 'COST_FALLBACK'), allowNull: false },
    plan_duration_days: { type: DataTypes.INTEGER, allowNull: false },
    feeds_per_day: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 2 },
    has_stock: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    daily_feed_cost: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
    total_plan_cost: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    state: { type: DataTypes.STRING(100), allowNull: true },
    district: { type: DataTypes.STRING(100), allowNull: true },
    active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  { tableName: 'feed_plans', underscored: true }
);
