const ApiError = require('../utils/ApiError');

// FARMER < VET_EXPERT < ADMIN - higher roles inherit all lower-role routes.
const RANK = { FARMER: 1, VET_EXPERT: 2, ADMIN: 3 };

function requireRole(minRole) {
  return (req, res, next) => {
    if (!req.user || req.user.is_guest) {
      return next(new ApiError(401, 'EXPERT_LOGIN_REQUIRED', 'Please log in as a Veterinary Expert or Administrator.'));
    }
    if (RANK[req.user.role] < RANK[minRole]) {
      return next(new ApiError(403, 'FORBIDDEN', 'Access denied. Insufficient role.'));
    }
    next();
  };
}

module.exports = { requireRole, RANK };
