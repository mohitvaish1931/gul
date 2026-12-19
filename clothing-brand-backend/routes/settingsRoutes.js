import express from 'express';
import { adminOnly } from '../middleware/authMiddleware.js';
import { getStoreSettings, updateStoreSettings } from '../utils/storeSettings.js';

const router = express.Router();

// @desc    Wholesale terms shown on the store (discount and minimum order)
// @route   GET /api/settings
router.get('/', async (req, res) => {
  res.json(await getStoreSettings());
});

// @desc    Change the wholesale terms
// @route   PUT /api/settings
router.put('/', adminOnly, async (req, res) => {
  const discount = Number(req.body.wholesaleDiscountPercent);
  const minPieces = Number(req.body.minOrderPieces);

  if (!Number.isFinite(discount) || discount < 0 || discount > 90) {
    return res.status(400).json({ message: 'Wholesale discount must be between 0 and 90 percent.' });
  }
  if (!Number.isInteger(minPieces) || minPieces < 1 || minPieces > 1000) {
    return res.status(400).json({ message: 'Minimum order must be a whole number of pieces between 1 and 1000.' });
  }

  res.json(await updateStoreSettings({
    wholesaleDiscountPercent: Math.round(discount * 100) / 100,
    minOrderPieces: minPieces,
  }));
});

export default router;
