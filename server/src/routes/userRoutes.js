const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const { strictAuth } = require('../middleware/authMiddleware');
const UserService = require('../services/UserService');

router.use(strictAuth);

/**
 * @swagger
 * /api/users/me:
 *   get:
 *     summary: Get current user's profile (UC-05)
 *     tags: [Users]
 */
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    res.json(await UserService.getProfile(req.user.mobile_number));
  })
);

router.put(
  '/me',
  asyncHandler(async (req, res) => {
    res.json(await UserService.updateProfile(req.user.mobile_number, req.body));
  })
);

module.exports = router;
