const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const auth = require('../middleware/authMiddleware');
const { RANK } = require('../middleware/rbacMiddleware');
const { optimizeRateLimiter } = require('../middleware/rateLimit');
const FeedPlanService = require('../services/FeedPlanService');
const Pdf = require('../services/PdfService');

const router = express.Router();
router.use(auth);

/**
 * @swagger
 * /api/feed-plans/optimize:
 *   post:
 *     summary: Generate an optimised feed plan with automatic optimizer selection (UC-12)
 *     description: >
 *       Body: { animal, prices?, available_stock?, feeds_per_day? }. The server computes the ICAR
 *       requirements from the animal, then runs QUANTITY (stock covers 30+ days), COST_FALLBACK
 *       (stock too small) or COST (no stock). Returns 422 INFEASIBLE or NO_PRICES, never 500.
 *     tags: [Feed Plans]
 */
router.post('/optimize', optimizeRateLimiter, asyncHandler(async (req, res) => {
  res.json(await FeedPlanService.optimize(req.user.mobile_number, req.body));
}));

/**
 * @swagger
 * /api/feed-plans:
 *   post:
 *     summary: Save a feed plan to history (UC-14)
 *     description: Body is the same as /optimize plus optional plan_name. The plan is recomputed server-side and stored with the animal snapshot in one transaction.
 *     tags: [Feed Plans]
 *   get:
 *     summary: List own feed plans (admins see all)
 *     tags: [Feed Plans]
 */
router.post('/', asyncHandler(async (req, res) => {
  res.status(201).json({ plan_id: await FeedPlanService.save(req.user.mobile_number, req.body) });
}));

router.get('/', asyncHandler(async (req, res) => {
  res.json(await FeedPlanService.list({
    userMobile: req.user.mobile_number,
    scopeAll: RANK[req.user.role] >= RANK.VET_EXPERT,
    page: req.query.page,
    limit: req.query.limit,
  }));
}));

/**
 * @swagger
 * /api/feed-plans/{id}:
 *   get:
 *     summary: Get a saved feed plan (own plans only, BR-07)
 *     tags: [Feed Plans]
 *   delete:
 *     summary: Soft-delete a saved feed plan
 *     tags: [Feed Plans]
 */
router.get('/:id', asyncHandler(async (req, res) => {
  res.json(await FeedPlanService.get(req.params.id, req.user));
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  res.json(await FeedPlanService.remove(req.params.id, req.user));
}));

/**
 * @swagger
 * /api/feed-plans/{id}/export:
 *   get:
 *     summary: Export a saved feed plan as PDF (UC-15)
 *     tags: [Feed Plans]
 */
router.get('/:id/export', asyncHandler(async (req, res) => {
  Pdf.feedPlanPdf(await FeedPlanService.get(req.params.id, req.user), res);
}));

module.exports = router;
