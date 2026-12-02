const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authMiddleware = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/rbacMiddleware');
const UserService = require('../services/UserService');

const router = express.Router();
router.use(authMiddleware, requireRole('ADMIN'));

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: List all users, paginated (UC-26, ADMIN only)
 *     tags: [Admin]
 *   post:
 *     summary: Create a new user (ADMIN only)
 *     tags: [Admin]
 * /api/admin/users/{mobile}/role:
 *   patch:
 *     summary: Change a user's role (BR-06, ADMIN only)
 *     tags: [Admin]
 * /api/admin/users/{mobile}/deactivate:
 *   patch:
 *     summary: Deactivate a user account (soft delete, BR-04)
 *     tags: [Admin]
 * /api/admin/users/{mobile}/reactivate:
 *   patch:
 *     summary: Reactivate a user account
 *     tags: [Admin]
 */
router.get('/users', asyncHandler(async (req, res) => res.json(await UserService.list(req.query))));
router.post('/users', asyncHandler(async (req, res) => {
  res.status(201).json(await UserService.createUser(req.body));
}));
router.patch('/users/:mobile/role', asyncHandler(async (req, res) => {
  res.json(await UserService.changeRole(req.params.mobile, req.body.role));
}));
router.patch('/users/:mobile/deactivate', asyncHandler(async (req, res) => {
  res.json(await UserService.setActive(req.params.mobile, false));
}));
router.patch('/users/:mobile/reactivate', asyncHandler(async (req, res) => {
  res.json(await UserService.setActive(req.params.mobile, true));
}));
router.delete('/users/:mobile', asyncHandler(async (req, res) => {
  res.json(await UserService.deleteUser(req.params.mobile));
}));

module.exports = router;
