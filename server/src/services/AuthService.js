const UserRepository = require('../repositories/UserRepository');
const OtpService = require('./OtpService');
const TokenService = require('./TokenService');
const { hashPassword, comparePassword, hashToken, generateOtp } = require('../utils/hash');
const ApiError = require('../utils/ApiError');

const MOBILE_RE = /^\+?[1-9]\d{9,14}$/;

class AuthService {
  async register({ mobile_number, name, password, state, district }) {
    if (!mobile_number || !password) {
      throw new ApiError(400, 'INVALID_INPUT', 'Mobile number and password are required.');
    }
    const cleanMobile = String(mobile_number).trim().startsWith('+')
      ? String(mobile_number).trim()
      : `+91${String(mobile_number).trim()}`;
    const existing = await UserRepository.findByMobile(cleanMobile);
    if (existing) {
      throw new ApiError(409, 'USER_EXISTS', 'An account with this mobile number already exists. Please log in.');
    }
    const passwordHash = await hashPassword(password);
    const user = await UserRepository.create({
      mobile_number: cleanMobile,
      name: name?.trim() || 'Farmer',
      role: 'FARMER',
      password_hash: passwordHash,
      state: state || 'Telangana',
      district: district || 'Hyderabad',
      mobile_verified: 1,
      email_verified: 0,
      active: 1,
    });
    return user;
  }

  async verifyRegistration() {
    throw new ApiError(
      403,
      'REGISTRATION_DISABLED',
      'User self-registration is disabled. Users must be provisioned directly in the database.'
    );
  }

  async resendOtp({ mobile_number, purpose }) {
    const user = await UserRepository.findByMobile(mobile_number);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
    const otp = await OtpService.issue(user, purpose === 'RESET' ? 'RESET' : 'REGISTER');
    return { otp_debug: otp };
  }

  async login({ mobile_number, password }) {
    const user = await UserRepository.findByMobile(mobile_number);
    if (!user) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid mobile number or password.');
    const ok = await comparePassword(password, user.password_hash);
    if (!ok) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid mobile number or password.');
    if (!user.active) throw new ApiError(403, 'ACCOUNT_DEACTIVATED', 'Account deactivated. Contact administrator.');
    if (!user.mobile_verified) throw new ApiError(403, 'MOBILE_NOT_VERIFIED', 'Please verify your mobile number first.');
    return user;
  }

  async forgotPassword({ mobile_number }) {
    const user = await UserRepository.findByMobile(mobile_number);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'No account with this mobile number.');
    const otp = await OtpService.issue(user, 'RESET');
    return { otp_debug: otp };
  }

  async verifyForgotPassword({ mobile_number, otp }) {
    const user = await UserRepository.findByMobile(mobile_number);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User not found.');
    await OtpService.verify(user, otp, 'RESET');
    const resetToken = generateOtp() + generateOtp(); // 12-char random token
    await UserRepository.update(mobile_number, {
      reset_token_hash: hashToken(resetToken),
      reset_token_expires_at: new Date(Date.now() + 10 * 60 * 1000),
    });
    return resetToken;
  }

  async resetPassword({ mobile_number, reset_token, new_password }) {
    if (!new_password || new_password.length < 8) {
      throw new ApiError(400, 'WEAK_PASSWORD', 'Password must be at least 8 characters.');
    }
    const user = await UserRepository.findByMobile(mobile_number);
    if (!user || !user.reset_token_hash) {
      throw new ApiError(400, 'RESET_TOKEN_INVALID', 'Invalid or expired reset token.');
    }
    if (new Date(user.reset_token_expires_at).getTime() < Date.now()) {
      throw new ApiError(400, 'RESET_TOKEN_EXPIRED', 'Reset token expired. Please start again.');
    }
    if (hashToken(reset_token) !== user.reset_token_hash) {
      throw new ApiError(400, 'RESET_TOKEN_INVALID', 'Invalid reset token.');
    }
    const password_hash = await hashPassword(new_password);
    await UserRepository.update(mobile_number, {
      password_hash,
      reset_token_hash: null,
      reset_token_expires_at: null,
    });
  }

  async logout(refreshToken) {
    if (refreshToken) await TokenService.revoke(refreshToken);
  }
}

module.exports = new AuthService();
