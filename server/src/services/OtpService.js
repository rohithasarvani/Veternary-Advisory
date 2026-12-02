const { generateOtp, hashOtp, compareOtp } = require('../utils/hash');
const UserRepository = require('../repositories/UserRepository');
const ApiError = require('../utils/ApiError');

const OTP_TTL_MS = 10 * 60 * 1000; // 10 min
const RESEND_COOLDOWN_MS = 30 * 1000; // 30s
const MAX_ATTEMPTS = 4;

class OtpService {
  // Generates + "sends" (mock: logs to console, returns plaintext so the
  // caller can put it in `otp_debug` per API_CONTRACT.md) an OTP for a user.
  async issue(user, purpose) {
    if (user.otp_last_sent_at) {
      const elapsed = Date.now() - new Date(user.otp_last_sent_at).getTime();
      if (elapsed < RESEND_COOLDOWN_MS) {
        throw new ApiError(429, 'OTP_COOLDOWN', `Please wait ${Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000)}s before requesting another OTP.`);
      }
    }
    const otp = generateOtp();
    await UserRepository.update(user.mobile_number, {
      otp_hash: hashOtp(otp),
      otp_purpose: purpose,
      otp_expires_at: new Date(Date.now() + OTP_TTL_MS),
      otp_last_sent_at: new Date(),
      otp_attempts: 0,
    });
    // MOCK SMS GATEWAY: in production this would call Twilio/MSG91.
    console.log(`[MOCK SMS] OTP for ${user.mobile_number} (${purpose}): ${otp}`);
    return otp;
  }

  async verify(user, otp, purpose) {
    if (!user.otp_hash || user.otp_purpose !== purpose) {
      throw new ApiError(400, 'OTP_INVALID', 'No OTP pending for this request.');
    }
    if (user.otp_attempts >= MAX_ATTEMPTS) {
      throw new ApiError(400, 'OTP_INVALID', 'Too many incorrect attempts. Please request a new OTP.');
    }
    if (new Date(user.otp_expires_at).getTime() < Date.now()) {
      throw new ApiError(400, 'OTP_EXPIRED', 'OTP expired. Please request a new one.');
    }
    const isValid = compareOtp(otp, user.otp_hash);
    if (!isValid) {
      await UserRepository.update(user.mobile_number, { otp_attempts: user.otp_attempts + 1 });
      throw new ApiError(400, 'OTP_INVALID', 'Incorrect OTP.');
    }
    await UserRepository.update(user.mobile_number, {
      otp_hash: null,
      otp_purpose: null,
      otp_expires_at: null,
      otp_attempts: 0,
    });
    return true;
  }
}

module.exports = new OtpService();
