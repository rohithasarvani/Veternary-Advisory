const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const auth = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/rbacMiddleware');
const TranslationService = require('../services/TranslationService');

const router = express.Router();

/**
 * @swagger
 * /api/translations:
 *   get:
 *     summary: Retrieve translations and supported languages from database
 *     tags: [Translations]
 *     parameters:
 *       - in: query
 *         name: lang
 *         schema:
 *           type: string
 *         description: Optional language code (e.g. en, te). If omitted, returns all languages.
 *     responses:
 *       200:
 *         description: Translations dictionary and available languages
 * /api/translations/languages:
 *   get:
 *     summary: List supported languages detected from database columns
 *     tags: [Translations]
 *   post:
 *     summary: Add a new language column to the MySQL database (VET_EXPERT or above)
 *     tags: [Translations]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code]
 *             properties:
 *               code:
 *                 type: string
 *                 example: hi
 *               label:
 *                 type: string
 *                 example: हिन्दी
 * /api/translations/{key}:
 *   put:
 *     summary: Update translations for a key across language columns (VET_EXPERT or above)
 *     tags: [Translations]
 */

/**
 * Public & Guest Accessible Routes
 * Both guest farmers and logged-in users can fetch translations and available languages.
 */
router.get(
  '/',
  auth,
  asyncHandler(async (req, res) => {
    if (req.query.lang) {
      const data = await TranslationService.getTranslationsByLang(req.query.lang);
      return res.json({ success: true, ...data });
    }
    const data = await TranslationService.getAllTranslations();
    return res.json({ success: true, ...data });
  })
);

router.get(
  '/languages',
  auth,
  asyncHandler(async (req, res) => {
    const languages = await TranslationService.getLanguages();
    res.json({ success: true, languages });
  })
);

/**
 * Administrative / Expert Routes
 * Manage scalable languages and translation keys.
 */
router.get(
  '/admin/table',
  auth,
  requireRole('VET_EXPERT'),
  asyncHandler(async (req, res) => {
    const data = await TranslationService.getAdminTable();
    res.json({ success: true, ...data });
  })
);

router.post(
  '/languages',
  auth,
  requireRole('VET_EXPERT'),
  asyncHandler(async (req, res) => {
    const { code, label } = req.body;
    const result = await TranslationService.addLanguageColumn(code, label);
    res.status(201).json(result);
  })
);

router.post(
  '/',
  auth,
  requireRole('VET_EXPERT'),
  asyncHandler(async (req, res) => {
    const { key, values, category } = req.body;
    const created = await TranslationService.createTranslation(key, values, category);
    res.status(201).json({ success: true, translation: created });
  })
);

router.put(
  '/:key',
  auth,
  requireRole('VET_EXPERT'),
  asyncHandler(async (req, res) => {
    const { key } = req.params;
    const { values, category } = req.body;
    const updated = await TranslationService.updateTranslation(key, values || req.body, category);
    res.json({ success: true, translation: updated });
  })
);

module.exports = router;
