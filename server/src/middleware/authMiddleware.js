const { verifyAccessToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');

const GUEST_ACCESS = {
  is_guest: true,
  role: 'GUEST',
};

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      req.user = verifyAccessToken(token);
      return next();
    } catch {
      // If token is invalid or expired, proceed to check guest access
    }
  }
  if (req.headers['x-guest-farmer'] === 'true' || req.query.guest === 'true' || !token) {
    req.user = { ...GUEST_ACCESS };
    return next();
  }
  return next(new ApiError(401, 'NO_TOKEN', 'Authorization token required.'));
}

function strictAuthMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return next(new ApiError(401, 'NO_TOKEN', 'Authorization token required.'));
  }
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(new ApiError(401, 'TOKEN_EXPIRED', 'Access token expired or invalid.'));
  }
}

module.exports = authMiddleware;
module.exports.strictAuth = strictAuthMiddleware;
module.exports.GUEST_ACCESS = GUEST_ACCESS;
