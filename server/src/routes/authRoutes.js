const express = require('express');
const router = express.Router();
const asyncHandler = require('../utils/asyncHandler');
const AuthService = require('../services/AuthService');
const TokenService = require('../services/TokenService');
const { loginRateLimiter } = require('../middleware/rateLimit');

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new farmer account (UC-01)
 *     tags: [Auth]
 */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const user = await AuthService.register(req.body);
    const { accessToken, refreshToken } = await TokenService.issueTokens(user);
    TokenService.setRefreshCookie(res, refreshToken);
    res.status(201).json({
      message: 'Account created successfully.',
      access_token: accessToken,
      role: user.role,
      name: user.name,
      mobile_number: user.mobile_number,
    });
  })
);

/**
 * @swagger
 * /api/auth/register/verify:
 *   post:
 *     summary: Verify OTP after registration (UC-01 alt flow)
 *     tags: [Auth]
 */
router.post(
  '/register/verify',
  asyncHandler(async (req, res) => {
    const user = await AuthService.verifyRegistration(req.body);
    const { accessToken, refreshToken } = await TokenService.issueTokens(user);
    TokenService.setRefreshCookie(res, refreshToken);
    res.status(200).json({ access_token: accessToken, role: user.role, name: user.name, mobile_number: user.mobile_number });
  })
);

router.post(
  '/resend-otp',
  asyncHandler(async (req, res) => {
    const result = await AuthService.resendOtp(req.body);
    res.status(200).json(result);
  })
);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login with mobile number + password (UC-02)
 *     tags: [Auth]
 */
router.post(
  '/login',
  loginRateLimiter,
  asyncHandler(async (req, res) => {
    const user = await AuthService.login(req.body);
    const { accessToken, refreshToken } = await TokenService.issueTokens(user);
    TokenService.setRefreshCookie(res, refreshToken);
    res.status(200).json({ access_token: accessToken, role: user.role, name: user.name, mobile_number: user.mobile_number });
  })
);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout and revoke refresh token (UC-03)
 *     tags: [Auth]
 */
router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    await AuthService.logout(req.cookies.refresh_token);
    TokenService.clearRefreshCookie(res);
    res.status(200).json({ message: 'Logged out.' });
  })
);

/**
 * @swagger
 * /api/auth/refresh:
 *   post:
 *     summary: Silently rotate access token using refresh cookie (UC-04)
 *     tags: [Auth]
 */
router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const accessToken = await TokenService.rotateAccessToken(req.cookies.refresh_token);
    res.status(200).json({ access_token: accessToken });
  })
);

router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const result = await AuthService.forgotPassword(req.body);
    res.status(200).json(result);
  })
);

router.post(
  '/forgot-password/verify',
  asyncHandler(async (req, res) => {
    const resetToken = await AuthService.verifyForgotPassword(req.body);
    res.status(200).json({ reset_token: resetToken });
  })
);

router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    await AuthService.resetPassword(req.body);
    res.status(200).json({ message: 'Password reset successfully.' });
  })
);

module.exports = router;
