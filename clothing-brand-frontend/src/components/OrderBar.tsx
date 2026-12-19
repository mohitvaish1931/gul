import { Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { useWholesale } from '../utils/useWholesale';
import { pieces, rupees } from '../utils/wholesale';
import './OrderBar.css';

// Running total of the wholesale order, with progress towards the minimum
const OrderBar = () => {
  const { state } = useAppContext();
  const { minPieces } = useWholesale();
  const count = state.cart.reduce((sum, item) => sum + (item.qty || 0), 0);
  if (count === 0) return null;

  const total = state.cart.reduce((sum, item) => sum + (item.qty || 0) * item.price, 0);
  const designs = new Set(state.cart.map((item) => item.id || item._id)).size;
  const short = Math.max(0, minPieces - count);
  const progress = Math.min(100, (count / minPieces) * 100);

  return (
    <aside className="order-bar" aria-label="Your order">
      <div className="order-bar-inner container">
        <div className="order-bar-text">
          <p className="order-bar-count">
            <strong>{pieces(count)}</strong> from {designs} {designs === 1 ? 'design' : 'designs'} · {rupees(total)}
          </p>
          <p className={`order-bar-goal${short ? '' : ' is-met'}`} aria-live="polite">
            {short ? `Add ${short} more ${short === 1 ? 'piece' : 'pieces'} to reach the ${minPieces}-piece minimum` : `Minimum of ${minPieces} pieces reached`}
          </p>
          <div className="order-bar-track" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
        </div>
        <Link to="/cart" className="btn btn-primary order-bar-button">Review order</Link>
      </div>
    </aside>
  );
};

export default OrderBar;
