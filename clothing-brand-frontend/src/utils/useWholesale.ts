import { useAppContext } from '../context/AppContext';
import { wholesaleUnitPrice } from './wholesale';

// Wholesale price per piece for a product, plus the order minimum
export function useWholesale() {
  const { state } = useAppContext();
  const terms = state.wholesale;
  return {
    terms,
    minPieces: terms.minOrderPieces,
    discount: terms.wholesaleDiscountPercent,
    unitPrice: (product: { price: number }) => wholesaleUnitPrice(product.price, terms.wholesaleDiscountPercent),
  };
}
