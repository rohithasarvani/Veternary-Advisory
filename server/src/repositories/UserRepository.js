const { User } = require('../models');

class UserRepository {
  findByMobile(mobile) {
    return User.findByPk(mobile);
  }

  findByGoogleId(googleId) {
    return User.findOne({ where: { google_id: googleId } });
  }

  findByEmail(email) {
    return User.findOne({ where: { email } });
  }

  create(data) {
    return User.create(data);
  }

  update(mobile, data) {
    return User.update(data, { where: { mobile_number: mobile } });
  }

  delete(mobile) {
    return User.destroy({ where: { mobile_number: mobile } });
  }

  async list({ role, active, offset = 0, limit = 20 } = {}) {
    const where = {};
    if (role) where.role = role;
    if (active !== undefined) where.active = active === 'true' || active === true;
    const { rows, count } = await User.findAndCountAll({
      where,
      offset,
      limit,
      order: [['mobile_number', 'ASC']],
    });
    return { rows, count };
  }
}

module.exports = new UserRepository();
