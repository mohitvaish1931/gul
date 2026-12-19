import StoreSettings from '../models/StoreSettings.js';

// The shop sells wholesale only. Every price shown or charged is the product's price
// minus the store-wide wholesale discount, and an order needs a minimum number of pieces.

const DEFAULTS = { wholesaleDiscountPercent: 0, minOrderPieces: 10 };
const CACHE_MS = 60 * 1000;

let cache = { value: null, at: 0 };

const pick = (doc) => ({
  wholesaleDiscountPercent: doc?.wholesaleDiscountPercent ?? DEFAULTS.wholesaleDiscountPercent,
  minOrderPieces: doc?.minOrderPieces ?? DEFAULTS.minOrderPieces,
});

export async function getStoreSettings() {
  if (cache.value && Date.now() - cache.at < CACHE_MS) return cache.value;
  const doc = await StoreSettings.findOne({ key: 'store' }).lean();
  cache = { value: pick(doc), at: Date.now() };
  return cache.value;
}

export async function updateStoreSettings(changes) {
  const doc = await StoreSettings.findOneAndUpdate(
    { key: 'store' },
    { $set: changes },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean();
  cache = { value: pick(doc), at: Date.now() };
  return cache.value;
}

// Keep in step with wholesaleUnitPrice() in clothing-brand-frontend/src/utils/wholesale.ts
export const wholesaleUnitPrice = (price, discountPercent) =>
  Math.round((Number(price) || 0) * (100 - (Number(discountPercent) || 0)) / 100);
