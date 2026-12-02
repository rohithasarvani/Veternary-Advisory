const UserRepository = require('../repositories/UserRepository');
const { User, RefreshToken, FeedPlan, FeedPlanItem } = require('../models');
const ApiError = require('../utils/ApiError');
const { hashPassword } = require('../utils/hash');

function toPublic(user) {
  return {
    mobile_number: user.mobile_number,
    name: user.name,
    email: user.email,
    role: user.role,
    state: user.state,
    district: user.district,
    mobile_verified: user.mobile_verified,
    active: user.active,
    created_at: user.createdAt,
  };
}

class UserService {
  async getProfile(mobile) {
    const user = await UserRepository.findByMobile(mobile);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
    return toPublic(user);
  }

  async updateProfile(mobile, { name, email, state, district }) {
    const data = {};
    if (name !== undefined) data.name = name;
    if (email !== undefined) data.email = email;
    if (state !== undefined) data.state = state;
    if (district !== undefined) data.district = district;
    await UserRepository.update(mobile, data);
    return this.getProfile(mobile);
  }

  async list({ role, active, page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    const { rows, count } = await UserRepository.list({ role, active, offset, limit });
    return { users: rows.map(toPublic), total: count, page: Number(page), limit: Number(limit) };
  }

  async changeRole(mobile, role) {
    if (!['VET_EXPERT', 'ADMIN'].includes(role)) {
      throw new ApiError(400, 'INVALID_ROLE', 'Role must be VET_EXPERT or ADMIN.');
    }
    const user = await UserRepository.findByMobile(mobile);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
    if (user.role === 'ADMIN' && role !== 'ADMIN' && user.active) {
      const activeAdminCount = await User.count({ where: { role: 'ADMIN', active: true } });
      if (activeAdminCount <= 1) {
        throw new ApiError(400, 'CANNOT_DEMOTE_LAST_ADMIN', 'Cannot change the role of the only active administrator in the system.');
      }
    }
    await UserRepository.update(mobile, { role });
    return this.getProfile(mobile);
  }

  async setActive(mobile, active) {
    const user = await UserRepository.findByMobile(mobile);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
    if (!active && user.role === 'ADMIN') {
      const activeAdminCount = await User.count({ where: { role: 'ADMIN', active: true } });
      if (activeAdminCount <= 1) {
        throw new ApiError(400, 'CANNOT_DEACTIVATE_LAST_ADMIN', 'Cannot deactivate the only active administrator in the system.');
      }
    }
    await UserRepository.update(mobile, { active });
    return this.getProfile(mobile);
  }

  async deleteUser(mobile) {
    const user = await UserRepository.findByMobile(mobile);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
    if (user.role === 'ADMIN' && user.active) {
      const activeAdminCount = await User.count({ where: { role: 'ADMIN', active: true } });
      if (activeAdminCount <= 1) {
        throw new ApiError(400, 'CANNOT_DELETE_LAST_ADMIN', 'Cannot delete the only active administrator in the system.');
      }
    }
    await RefreshToken.destroy({ where: { user_mobile: mobile } });
    const plans = await FeedPlan.findAll({ where: { user_mobile: mobile } });
    for (const p of plans) {
      await FeedPlanItem.destroy({ where: { feed_plan_id: p.id } });
      await p.destroy();
    }
    await UserRepository.delete(mobile);
    return { message: 'User deleted successfully.' };
  }

  async createUser({ mobile_number, name, email, role, password, state, district }) {
    if (!mobile_number || !name || !role || !password) {
      throw new ApiError(400, 'MISSING_FIELDS', 'Mobile number, name, role, and password are required.');
    }
    let formattedMobile = String(mobile_number).trim();
    if (/^\d{10}$/.test(formattedMobile)) {
      formattedMobile = `+91${formattedMobile}`;
    }
    if (!/^\+[1-9]\d{6,14}$/.test(formattedMobile)) {
      throw new ApiError(400, 'INVALID_MOBILE', 'Invalid mobile number format. Please enter a valid 10-digit number or E.164 format (e.g. +919876543210).');
    }
    if (!['VET_EXPERT', 'ADMIN'].includes(role)) {
      throw new ApiError(400, 'INVALID_ROLE', 'Role must be VET_EXPERT or ADMIN.');
    }
    if (String(password).length < 6) {
      throw new ApiError(400, 'WEAK_PASSWORD', 'Password must be at least 6 characters long.');
    }
    const existing = await UserRepository.findByMobile(formattedMobile);
    if (existing) {
      throw new ApiError(409, 'USER_EXISTS', 'A user with this mobile number already exists.');
    }
    if (email && String(email).trim()) {
      const cleanEmail = String(email).trim().toLowerCase();
      const existingEmail = await UserRepository.findByEmail(cleanEmail);
      if (existingEmail) {
        throw new ApiError(409, 'EMAIL_EXISTS', 'A user with this email already exists.');
      }
    }
    const password_hash = await hashPassword(String(password));
    const user = await UserRepository.create({
      mobile_number: formattedMobile,
      name: String(name).trim(),
      email: email && String(email).trim() ? String(email).trim().toLowerCase() : null,
      role,
      state: state && String(state).trim() ? String(state).trim() : null,
      district: district && String(district).trim() ? String(district).trim() : null,
      password_hash,
      mobile_verified: true,
      email_verified: !!(email && String(email).trim()),
      active: true,
    });
    return toPublic(user);
  }
}

module.exports = new UserService();
