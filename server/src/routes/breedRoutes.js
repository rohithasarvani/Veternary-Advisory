const express = require('express');
const auth = require('../middleware/authMiddleware');

const router = express.Router();
router.use(auth);

// Common breeds offered as dropdown suggestions. The breed is a farmer-provided descriptor and does
// not change the ICAR requirement calculation. "Other" lets the farmer type any breed.
const BREEDS = {
  CATTLE: ['Holstein Friesian (HF) cross', 'Jersey cross', 'Sahiwal', 'Gir', 'Red Sindhi', 'Tharparkar', 'Rathi', 'Kankrej', 'Ongole', 'Deoni', 'Local / non-descript'],
  BUFFALO: ['Murrah', 'Nili-Ravi', 'Jaffarabadi', 'Mehsana', 'Surti', 'Banni', 'Pandharpuri', 'Bhadawari', 'Local / non-descript'],
};

/**
 * @swagger
 * /api/breeds:
 *   get:
 *     summary: Suggested breed names for the animal profile form
 *     tags: [Nutrients]
 */
router.get('/', (req, res) => {
  const type = String(req.query.animal_type || '').toUpperCase();
  res.json(type && BREEDS[type] ? { [type]: BREEDS[type] } : BREEDS);
});

module.exports = router;
