import mongoose from 'mongoose';

// Store-wide wholesale terms (a single document, key "store"), edited in Admin > Store settings
const storeSettingsSchema = mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'store' },
    // Wholesale price per piece = product price minus this percentage
    wholesaleDiscountPercent: { type: Number, default: 0, min: 0, max: 90 },
    // Smallest order accepted, counted in pieces across all designs and sizes
    minOrderPieces: { type: Number, default: 10, min: 1, max: 1000 },
  },
  { timestamps: true }
);

const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);
export default StoreSettings;
