const { RefreshToken } = require('../models');
const { Op } = require('sequelize');

class RefreshTokenRepository {
  create(data) {
    return RefreshToken.create(data);
  }

  findValidByHash(tokenHash) {
    return RefreshToken.findOne({
      where: { token_hash: tokenHash, is_revoked: false, expires_at: { [Op.gt]: new Date() } },
    });
  }

  revoke(id) {
    return RefreshToken.update({ is_revoked: true }, { where: { id } });
  }

  revokeAllForUser(mobile) {
    return RefreshToken.update({ is_revoked: true }, { where: { user_mobile: mobile } });
  }
}

module.exports = new RefreshTokenRepository();
