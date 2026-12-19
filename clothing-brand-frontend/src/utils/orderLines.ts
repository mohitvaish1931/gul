import type { Dispatch } from 'react';
import type { Product } from '../context/AppContext';
import { wholesaleUnitPrice } from './wholesale';

// Wholesale buyers order several pieces of a design, spread over sizes.
// Quantities are kept per size; '' stands for a design without sizes.

export type SizeQuantities = Record<string, number>;

export const totalPieces = (quantities: SizeQuantities) =>
  Object.values(quantities).reduce((sum, n) => sum + (n || 0), 0);

export const sizesOf = (product: Pick<Product, 'sizes'>) =>
  product.sizes && product.sizes.length > 0 ? product.sizes : [''];

// Adds one order line per size, priced at the wholesale price per piece
export function addToOrder(
  dispatch: Dispatch<{ type: 'ADD_TO_CART'; payload: Product & { qty?: number } }>,
  product: Product,
  quantities: SizeQuantities,
  discountPercent: number,
) {
  const id = product.id || product._id;
  const price = wholesaleUnitPrice(product.price, discountPercent);
  for (const [size, qty] of Object.entries(quantities)) {
    if (!qty) continue;
    dispatch({
      type: 'ADD_TO_CART',
      payload: {
        ...product,
        id: id as string,
        retailPrice: product.price,
        price,
        qty,
        selectedSize: size || undefined,
        selectedColor: product.colors?.length === 1 ? product.colors[0] : undefined,
      } as Product & { qty: number; retailPrice: number },
    });
  }
}
