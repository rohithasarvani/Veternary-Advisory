const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const auth = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/rbacMiddleware');
const IngredientService = require('../services/IngredientService');

const router = express.Router();
router.use(auth);

/**
 * @swagger
 * /api/ingredients/catalog:
 *   get:
 *     summary: Active ingredients with nutrient values and default prices for the farmer's region
 *     tags: [Ingredients]
 * /api/ingredients/bulk/prices:
 *   post:
 *     summary: Bulk upload prices from CSV or JSON (VET_EXPERT or above)
 *     tags: [Ingredients]
 * /api/ingredients/bulk/ingredients:
 *   post:
 *     summary: Bulk upload ingredients from CSV or JSON (VET_EXPERT or above)
 *     tags: [Ingredients]
 * /api/ingredients:
 *   get:
 *     summary: List ingredients (UC-18)
 *     tags: [Ingredients]
 *   post:
 *     summary: Add an ingredient (VET_EXPERT or above)
 *     tags: [Ingredients]
 * /api/ingredients/{id}:
 *   get:
 *     summary: Get one ingredient
 *     tags: [Ingredients]
 *   put:
 *     summary: Update ingredient nutrient data (VET_EXPERT or above)
 *     tags: [Ingredients]
 * /api/ingredients/{id}/deactivate:
 *   patch:
 *     summary: Soft-delete an ingredient (BR-04)
 *     tags: [Ingredients]
 * /api/ingredients/{id}/prices:
 *   get:
 *     summary: Default prices for an ingredient
 *     tags: [Ingredients]
 *   put:
 *     summary: Set a default price (state/district optional)
 *     tags: [Ingredients]
 */
router.get('/catalog', asyncHandler(async (req, res) => {
  const user = req.query.state ? { state: req.query.state, district: req.query.district } : await IngredientService.regionOf(req.user.mobile_number);
  res.json(await IngredientService.catalog(user));
}));

router.post('/bulk/prices', requireRole('VET_EXPERT'), asyncHandler(async (req, res) => {
  res.json(await IngredientService.bulkUploadPrices(req.body, req.user.mobile_number));
}));

router.post('/bulk/ingredients', requireRole('VET_EXPERT'), asyncHandler(async (req, res) => {
  res.json(await IngredientService.bulkUploadIngredients(req.body, req.user.mobile_number));
}));

router.get('/', asyncHandler(async (req, res) => res.json(await IngredientService.list(req.query.active))));
router.get('/:id', asyncHandler(async (req, res) => res.json(await IngredientService.get(req.params.id))));
router.post('/', requireRole('VET_EXPERT'), asyncHandler(async (req, res) => {
  res.status(201).json(await IngredientService.create(req.body, req.user.mobile_number));
}));
router.put('/:id', requireRole('VET_EXPERT'), asyncHandler(async (req, res) => {
  res.json(await IngredientService.update(req.params.id, req.body, req.user.mobile_number));
}));
router.patch('/:id/deactivate', requireRole('VET_EXPERT'), asyncHandler(async (req, res) => {
  res.json(await IngredientService.deactivate(req.params.id, req.user.mobile_number));
}));
router.get('/:id/prices', asyncHandler(async (req, res) => res.json(await IngredientService.getPrices(req.params.id))));
router.put('/:id/prices', requireRole('VET_EXPERT'), asyncHandler(async (req, res) => {
  res.json(await IngredientService.upsertPrice(req.params.id, req.body, req.user.mobile_number));
}));

module.exports = router;
