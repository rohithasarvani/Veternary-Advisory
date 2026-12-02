const bcrypt = require('bcrypt');
const crypto = require('crypto');

const BCRYPT_COST = 12;

function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

function comparePassword(password, hash) {
  if (!hash) return Promise.resolve(false);
  return bcrypt.compare(password, hash);
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// OTP stored as HMAC-SHA256 hash, never plaintext (security fix from the
// vet-scientist presentation's "Issues Resolved" slide). Timing-safe compare.
function hashOtp(otp) {
  return crypto
    .createHmac('sha256', process.env.OTP_HMAC_SECRET)
    .update(otp)
    .digest('hex');
}

function compareOtp(otp, hash) {
  if (!hash) return false;
  const candidate = Buffer.from(hashOtp(otp));
  const actual = Buffer.from(hash);
  if (candidate.length !== actual.length) return false;
  return crypto.timingSafeEqual(candidate, actual);
}

function generateOtp() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

module.exports = {
  hashPassword,
  comparePassword,
  hashToken,
  hashOtp,
  compareOtp,
  generateOtp,
};
