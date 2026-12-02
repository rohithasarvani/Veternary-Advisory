const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { hashToken } = require('../utils/hash');
const RefreshTokenRepository = require('../repositories/RefreshTokenRepository');
const ApiError = require('../utils/ApiError');

const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

class TokenService {
  async issueTokens(user) {
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    await RefreshTokenRepository.create({
      user_mobile: user.mobile_number,
      token_hash: hashToken(refreshToken),
      expires_at: new Date(Date.now() + REFRESH_COOKIE_MAX_AGE_MS),
    });
    return { accessToken, refreshToken };
  }

  setRefreshCookie(res, refreshToken) {
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: REFRESH_COOKIE_MAX_AGE_MS,
      path: '/api/auth',
    });
  }

  clearRefreshCookie(res) {
    res.clearCookie('refresh_token', { path: '/api/auth' });
  }

  async rotateAccessToken(refreshToken) {
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch (e) {
      throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token invalid or expired.');
    }
    const record = await RefreshTokenRepository.findValidByHash(hashToken(refreshToken));
    if (!record) {
      throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token revoked or expired.');
    }
    const UserRepository = require('../repositories/UserRepository');
    const user = await UserRepository.findByMobile(payload.mobile_number);
    if (!user || !user.active) {
      throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'User no longer active.');
    }
    return signAccessToken(user);
  }

  async revoke(refreshToken) {
    const record = await RefreshTokenRepository.findValidByHash(hashToken(refreshToken));
    if (record) await RefreshTokenRepository.revoke(record.id);
  }
}

module.exports = new TokenService();
