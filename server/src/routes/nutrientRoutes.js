const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const auth = require('../middleware/authMiddleware');
const NutrientService = require('../services/NutrientService');

const router = express.Router();
router.use(auth);

/**
 * @swagger
 * /api/nutrients/requirements:
 *   post:
 *     summary: Compute daily nutrient requirements from the farmer's animal details (UC-06, UC-10)
 *     description: >
 *       Body: animal_type, breed_name, body_weight_kg, lactation_stage, actual_milk_yield_l,
 *       milk_fat_pct. Uses the ICAR 2024 tables stored in the database.
 *       Milk yield is not predicted; it is categorised LOW / MEDIUM / HIGH.
 *     tags: [Nutrients]
 */
router.post('/requirements', asyncHandler(async (req, res) => {
  res.json(await NutrientService.requirements(req.body));
}));

module.exports = router;
