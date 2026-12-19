// Wholesale terms. The shop sells wholesale only: every price is per piece, after the
// store-wide wholesale discount, and an order needs a minimum number of pieces.
// The server charges with the same rule (clothing-brand-backend/utils/storeSettings.js).

export interface WholesaleTerms {
  wholesaleDiscountPercent: number;
  minOrderPieces: number;
}

export const DEFAULT_WHOLESALE: WholesaleTerms = { wholesaleDiscountPercent: 0, minOrderPieces: 10 };

export const wholesaleUnitPrice = (price: number, discountPercent: number) =>
  Math.round((Number(price) || 0) * (100 - (Number(discountPercent) || 0)) / 100);

export const rupees = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

export const pieces = (n: number) => `${n} ${n === 1 ? 'piece' : 'pieces'}`;

export const readTerms = (value: unknown): WholesaleTerms | null => {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<WholesaleTerms>;
  if (typeof v.wholesaleDiscountPercent !== 'number' || typeof v.minOrderPieces !== 'number') return null;
  return { wholesaleDiscountPercent: v.wholesaleDiscountPercent, minOrderPieces: v.minOrderPieces };
};
