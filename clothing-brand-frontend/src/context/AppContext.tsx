import { createContext, useContext, useReducer, type ReactNode, useEffect } from 'react';
import { API_BASE_URL, API_ENDPOINTS, AUTH_EXPIRED_EVENT, type ProductListResponse } from '../utils/api';
import { DEFAULT_WHOLESALE, readTerms, wholesaleUnitPrice, type WholesaleTerms } from '../utils/wholesale';

export interface Product {
  id: string | number;
  _id?: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  images?: string[];
  videos?: string[];
  sale?: boolean;
  soldOut?: boolean;
  category: string;
  subcategory?: string;
  description?: string;
  features?: string[];
  materials?: string[];
  dimensions?: string;
  weight?: string;
  specifications?: string[];
  careInstructions?: string[];
  fitNote?: string;
  averageRating?: number;
  reviewCount?: number;
  stock?: number;
  countInStock?: number;
  colors?: string[];
  sizes?: string[];
  selectedSize?: string;
  selectedColor?: string;
  shapes?: string[];
  selectedShape?: string;
  productLink?: string;
  status?: 'published' | 'pre-upload';
  displayOrder?: number;
  quantity?: number;
  isBOGO?: boolean;
  showOnHomepage?: boolean;
  createdAt?: string;
}

export interface Video {
  id: string;
  title: string;
  url: string;
}

export interface Banner {
  id: string;
  text: string;
  type?: 'info' | 'hot' | 'new' | 'sold-out';
}

export interface Coupon {
  code: string;
  discountPercent: number;
  active: boolean;
  productId?: string | number | null;
  expiresAt?: string | null;
  usageLimit?: number | null;
  used?: number;
}

export interface CartItem extends Product {
  qty: number;
  // The product's own price; `price` holds the wholesale price per piece
  retailPrice?: number;
}

export interface User {
  id: string;
  _id?: string;
  email: string;
  name: string;
  isAdmin?: boolean;
  token?: string;
}

interface AppState {
  user: User | null;
  cart: CartItem[];
  wishlist: Product[];
  isSignInOpen: boolean;
  searchQuery: string;
  searchResults: Product[];
  isSearchOpen: boolean;
  products: Product[];
  videos: Video[];
  banners: Banner[];
  coupons: Coupon[];
  orders: any[];
  wholesale: WholesaleTerms;
}

type AppAction =
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'LOGOUT' }
  | { type: 'SET_PRODUCTS'; payload: Product[] }
  | { type: 'ADD_PRODUCT'; payload: Product }
  | { type: 'UPDATE_PRODUCT'; payload: Product }
  | { type: 'REMOVE_PRODUCT'; payload: string | number }
  | { type: 'SET_VIDEOS'; payload: Video[] }
  | { type: 'ADD_VIDEO'; payload: Video }
  | { type: 'REMOVE_VIDEO'; payload: string }
  | { type: 'SET_BANNERS'; payload: Banner[] }
  | { type: 'ADD_BANNER'; payload: Banner }
  | { type: 'UPDATE_BANNER'; payload: Banner }
  | { type: 'REMOVE_BANNER'; payload: string }
  | { type: 'SET_COUPONS'; payload: Coupon[] }
  | { type: 'ADD_COUPON'; payload: Coupon }
  | { type: 'UPDATE_COUPON'; payload: Coupon }
  | { type: 'REMOVE_COUPON'; payload: string }
  | { type: 'ADD_TO_CART'; payload: Product & { qty?: number } }
  | { type: 'REMOVE_FROM_CART'; payload: { id: string | number; selectedSize?: string; selectedColor?: string } }
  | { type: 'UPDATE_CART_QUANTITY'; payload: { id: string | number; qty: number; selectedSize?: string; selectedColor?: string } }
  | { type: 'UPDATE_CART_SHAPE'; payload: { id: string | number; shape: string } }
  | { type: 'CLEAR_CART' }
  | { type: 'ADD_TO_WISHLIST'; payload: Product }
  | { type: 'REMOVE_FROM_WISHLIST'; payload: string | number }
  | { type: 'TOGGLE_SIGNIN'; payload?: boolean }
  | { type: 'SET_SEARCH_QUERY'; payload: string }
  | { type: 'SET_SEARCH_RESULTS'; payload: Product[] }
  | { type: 'TOGGLE_SEARCH'; payload?: boolean }
  | { type: 'SET_ORDERS'; payload: any[] }
  | { type: 'UPDATE_ORDER'; payload: any }
  | { type: 'SET_CART'; payload: CartItem[] }
  | { type: 'SET_WHOLESALE'; payload: WholesaleTerms };

const loadInitialUser = () => {
  try {
    const item = localStorage.getItem('rr_user');
    const user = item ? JSON.parse(item) : null;
    // Sessions saved before login tokens existed can't call protected APIs - ask to log in again
    return user && user.token ? user : null;
  } catch { return null; }
};

const loadInitialCart = () => {
  try {
    const item = localStorage.getItem('rr_cart');
    return item ? JSON.parse(item) : [];
  } catch { return []; }
};

const initialState: AppState = {
  user: loadInitialUser(),
  cart: loadInitialCart(),
  wishlist: [],
  isSignInOpen: false,
  searchQuery: '',
  searchResults: [],
  isSearchOpen: false,
  products: [],
  videos: [],
  banners: [],
  coupons: [],
  orders: [],
  wholesale: DEFAULT_WHOLESALE,
};

const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'LOGOUT':
      return { ...state, user: null };
    case 'SET_PRODUCTS':
      return { ...state, products: action.payload };
    case 'ADD_PRODUCT':
      return { ...state, products: [...state.products, action.payload] };
    case 'UPDATE_PRODUCT':
      return { ...state, products: state.products.map(p => (p.id || p._id) === (action.payload.id || action.payload._id) ? action.payload : p) };
    case 'REMOVE_PRODUCT':
      return { ...state, products: state.products.filter(p => (p.id || p._id) !== action.payload) };
    case 'SET_VIDEOS':
      return { ...state, videos: action.payload };
    case 'ADD_VIDEO':
      return { ...state, videos: [...state.videos, action.payload] };
    case 'REMOVE_VIDEO':
      return { ...state, videos: state.videos.filter(v => v.id !== action.payload) };
    case 'SET_BANNERS':
      return { ...state, banners: action.payload };
    case 'ADD_BANNER':
      return { ...state, banners: [...state.banners, action.payload] };
    case 'UPDATE_BANNER':
      return { ...state, banners: state.banners.map(b => b.id === action.payload.id ? action.payload : b) };
    case 'REMOVE_BANNER':
      return { ...state, banners: state.banners.filter(b => b.id !== action.payload) };
    case 'SET_COUPONS':
      return { ...state, coupons: action.payload };
    case 'ADD_COUPON':
      return { ...state, coupons: [...state.coupons, action.payload] };
    case 'UPDATE_COUPON':
      return { ...state, coupons: state.coupons.map(c => c.code === action.payload.code ? action.payload : c) };
    case 'REMOVE_COUPON':
      return { ...state, coupons: state.coupons.filter(c => c.code !== action.payload) };
    
    case 'SET_CART':
      return { ...state, cart: action.payload };
    case 'SET_WHOLESALE':
      // Re-price the saved order with the current wholesale discount
      return {
        ...state,
        wholesale: action.payload,
        cart: state.cart.map((item) => {
          const retailPrice = item.retailPrice ?? item.price;
          return { ...item, retailPrice, price: wholesaleUnitPrice(retailPrice, action.payload.wholesaleDiscountPercent) };
        }),
      };
    case 'ADD_TO_CART': {
      const existingCartItemIndex = state.cart.findIndex(
        item => item.id === action.payload.id && 
                item.selectedSize === action.payload.selectedSize && 
                item.selectedColor === action.payload.selectedColor
      );
      if (existingCartItemIndex >= 0) {
        const newCart = [...state.cart];
        newCart[existingCartItemIndex] = {
          ...newCart[existingCartItemIndex],
          qty: newCart[existingCartItemIndex].qty + (action.payload.qty || 1)
        };
        return { ...state, cart: newCart };
      }
      return {
        ...state,
        cart: [...state.cart, { ...action.payload, qty: action.payload.qty || 1 }],
      };
    }

    case 'REMOVE_FROM_CART':
      return {
        ...state,
        cart: state.cart.filter(item => 
          !(item.id === action.payload.id && 
            item.selectedSize === action.payload.selectedSize && 
            item.selectedColor === action.payload.selectedColor)
        ),
      };
    
    case 'UPDATE_CART_QUANTITY':
      return {
        ...state,
        cart: state.cart.map(item =>
          item.id === action.payload.id && 
          item.selectedSize === action.payload.selectedSize && 
          item.selectedColor === action.payload.selectedColor
            ? { ...item, qty: action.payload.qty }
            : item
        ),
      };
    
    case 'UPDATE_CART_SHAPE':
      return {
        ...state,
        cart: state.cart.map(item =>
          item.id === action.payload.id
            ? { ...item, selectedShape: action.payload.shape }
            : item
        ),
      };
    
    case 'CLEAR_CART':
      return { ...state, cart: [] };
    
    case 'ADD_TO_WISHLIST':
      if (state.wishlist.find(item => item.id === action.payload.id)) {
        return state;
      }
      return {
        ...state,
        wishlist: [...state.wishlist, action.payload],
      };
    
    case 'REMOVE_FROM_WISHLIST':
      return {
        ...state,
        wishlist: state.wishlist.filter(item => item.id !== action.payload),
      };
    
    case 'TOGGLE_SIGNIN':
      return {
        ...state,
        isSignInOpen: action.payload !== undefined ? action.payload : !state.isSignInOpen,
      };
    
    case 'SET_SEARCH_QUERY':
      return { ...state, searchQuery: action.payload };
    
    case 'SET_SEARCH_RESULTS':
      return { ...state, searchResults: action.payload };
    
    case 'TOGGLE_SEARCH':
      return {
        ...state,
        isSearchOpen: action.payload !== undefined ? action.payload : !state.isSearchOpen,
      };
    
    case 'SET_ORDERS':
      return { ...state, orders: action.payload };
    
    case 'UPDATE_ORDER':
      return { ...state, orders: state.orders.map(o => o._id === action.payload._id ? action.payload : o) };
    
    default:
      return state;
  }
};

const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | null>(null);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Fetch from MongoDB backend on mount - with seed data fallback
  useEffect(() => {
    let mounted = true;
    const hydrate = async () => {
      // Try to fetch from MongoDB backend
      try {
        // Reuse the early prefetch started in index.html instead of downloading products again
        const prefetchedProducts = window.__PRODUCTS_PROMISE__;
        const [prodsData, vidRes, banRes] = await Promise.all([
          Promise.resolve(prefetchedProducts).then((data): Promise<ProductListResponse | null> | ProductListResponse =>
            data || fetch(API_ENDPOINTS.PRODUCTS).then((res) => (res.ok ? res.json() : null))
          ),
          fetch(API_ENDPOINTS.VIDEOS),
          fetch(API_ENDPOINTS.BANNERS),
        ]);

        let hasBackendData = false;

        // Wholesale terms come with the product list; ask for them separately if they didn't
        const terms = prodsData && !Array.isArray(prodsData) ? readTerms(prodsData.wholesale) : null;
        if (terms) {
          if (mounted) dispatch({ type: 'SET_WHOLESALE', payload: terms });
        } else {
          fetch(`${API_BASE_URL}/api/settings`)
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => { const t = readTerms(data); if (t && mounted) dispatch({ type: 'SET_WHOLESALE', payload: t }); })
            .catch(() => { /* prices fall back to the defaults */ });
        }

        if (prodsData) {
          const prodsArray = Array.isArray(prodsData) ? prodsData : (prodsData.products || []);
          if (mounted && prodsArray && prodsArray.length > 0) {
            dispatch({ type: 'SET_PRODUCTS', payload: prodsArray });
            hasBackendData = true;
          }
        }
        
        if (vidRes.ok) {
          const vids = await vidRes.json();
          if (mounted) dispatch({ type: 'SET_VIDEOS', payload: vids });
        }
        if (banRes.ok) {
          const bans = await banRes.json();
          if (mounted) dispatch({ type: 'SET_BANNERS', payload: bans });
        }

        // If no backend products, keep showing seed data
        if (!hasBackendData && mounted) {
          console.warn('Backend returned no products, keeping seed data');
        }
      } catch (e) {
        console.error('Failed to fetch from backend:', e);
        // Keep showing seed data as fallback
        console.log('Using seed data as fallback');
      }
    };
    hydrate();
    return () => { mounted = false; };
  }, []);

  // Coupons are admin data - load them only for a logged-in admin
  const adminToken = state.user?.isAdmin ? state.user.token : undefined;
  useEffect(() => {
    if (!adminToken) return;
    let mounted = true;
    fetch(API_ENDPOINTS.COUPONS, { headers: { Authorization: `Bearer ${adminToken}` } })
      .then((res) => (res.ok ? res.json() : null))
      .then((coupons) => {
        if (mounted && coupons) dispatch({ type: 'SET_COUPONS', payload: coupons });
      })
      .catch(() => { /* admin pages show their own errors */ });
    return () => { mounted = false; };
  }, [adminToken]);

  // Log out when the API says the saved token is no longer valid
  useEffect(() => {
    const onExpired = () => dispatch({ type: 'LOGOUT' });
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  // Persist user and cart to localStorage
  useEffect(() => {
    try {
      if (state.user) {
        localStorage.setItem('rr_user', JSON.stringify(state.user));
      } else {
        localStorage.removeItem('rr_user');
      }
    } catch {
      // storage unavailable (private mode) - ignore
    }
  }, [state.user]);

  useEffect(() => {
    try {
      localStorage.setItem('rr_cart', JSON.stringify(state.cart));
    } catch {
      // storage unavailable (private mode) - ignore
    }
  }, [state.cart]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
