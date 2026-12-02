const express = require('express');

const router = express.Router();
router.use('/auth', require('./authRoutes'));
router.use('/users', require('./userRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/breeds', require('./breedRoutes'));
router.use('/nutrients', require('./nutrientRoutes'));
router.use('/ingredients', require('./ingredientRoutes'));
router.use('/feed-plans', require('./feedPlanRoutes'));
router.use('/translations', require('./translationRoutes'));

module.exports = router;
