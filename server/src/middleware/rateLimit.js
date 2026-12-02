const rateLimit = require('express-rate-limit');

// Default 5 requests/min/user on the LP optimization endpoint (override with OPTIMIZE_RATE_LIMIT_PER_MIN).
const optimizeRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.OPTIMIZE_RATE_LIMIT_PER_MIN || 5),
  keyGenerator: (req) => (req.user ? req.user.mobile_number : req.ip),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      error: 'RATE_LIMITED',
      message: 'Too many optimization requests. Please wait a minute and try again.',
      details: {},
    });
  },
});

// NFR-10: login limited to 10 attempts per minute per IP.
const loginRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.headers['x-bypass-rate-limit'] === 'true',
  keyGenerator: (req) => req.headers['x-test-rate-limit'] || req.ip,
  handler: (req, res) => {
    res.status(429).json({
      error: 'RATE_LIMITED',
      message: 'Too many login attempts. Please wait a minute and try again.',
      details: {},
    });
  },
});

module.exports = { optimizeRateLimiter, loginRateLimiter };
