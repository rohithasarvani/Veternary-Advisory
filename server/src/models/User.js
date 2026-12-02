const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// mobile_number (E.164) is the PRIMARY KEY per SRS §2.5 - no surrogate integer PK.
const User = sequelize.define(
  'User',
  {
    mobile_number: { type: DataTypes.STRING(15), primaryKey: true },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: true },
    password_hash: { type: DataTypes.STRING, allowNull: true }, // null for Google-only accounts
    google_id: { type: DataTypes.STRING, allowNull: true, unique: true },
    role: {
      type: DataTypes.ENUM('FARMER', 'VET_EXPERT', 'ADMIN'),
      allowNull: false,
      defaultValue: 'FARMER',
    },
    state: { type: DataTypes.STRING, allowNull: true },
    district: { type: DataTypes.STRING, allowNull: true },
    mobile_verified: { type: DataTypes.BOOLEAN, defaultValue: false },
    email_verified: { type: DataTypes.BOOLEAN, defaultValue: false },
    otp_hash: { type: DataTypes.STRING, allowNull: true },
    otp_purpose: { type: DataTypes.ENUM('REGISTER', 'RESET'), allowNull: true },
    otp_expires_at: { type: DataTypes.DATE, allowNull: true },
    otp_last_sent_at: { type: DataTypes.DATE, allowNull: true },
    otp_attempts: { type: DataTypes.INTEGER, defaultValue: 0 },
    reset_token_hash: { type: DataTypes.STRING, allowNull: true },
    reset_token_expires_at: { type: DataTypes.DATE, allowNull: true },
    active: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  {
    tableName: 'users',
    underscored: true,
  }
);

module.exports = User;
