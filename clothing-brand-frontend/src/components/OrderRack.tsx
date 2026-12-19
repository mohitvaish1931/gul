import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { useAppContext, type Product } from '../context/AppContext';
import SizeQuantityPicker from './SizeQuantityPicker';
import { addToOrder, sizesOf, totalPieces, type SizeQuantities } from '../utils/orderLines';
import { API_ENDPOINTS } from '../utils/api';
import { getImageUrl } from '../utils/mediaHelper';
import { splitProductName } from '../utils/productName';
import { trackAddToCart } from '../utils/analytics';
import { useWholesale } from '../utils/useWholesale';
import { pieces, rupees } from '../utils/wholesale';
import './OrderRack.css';

// The wholesale order page: designs hang on a rail like a showroom rack. The front one is
// selected; scroll, swipe or use the arrows to bring the next forward, pick pieces per size
// on the right and add them to the order.

interface Layout {
  cardW: number;
  cardH: number;
  hookH: number;
  fx: number;
  fy: number;
  angle: number;
  step: number;
  decay: number;
  behind: number;
  minScale: number;
}

function computeLayout(width: number, height: number): Layout {
  const compact = width < 560;
  const behind = compact ? 5 : 7;
  const stepF = compact ? 0.2 : 0.22; // gap between hooks, as a share of card width
  const decay = 0.86; // each gap is a little shorter, so the rail recedes
  const angle = ((compact ? 9 : 13) * Math.PI) / 180;
  const minScale = compact ? 0.62 : 0.5;
  const hookF = 0.1;
  const railF = (stepF * (1 - decay ** behind)) / (1 - decay);
  const lastScale = Math.max(minScale, 1 - 0.065 * behind);
  const padTop = 20;
  const padBottom = compact ? 34 : 56;

  const widthF = 0.5 + railF * Math.cos(angle) + 0.5 * lastScale + 0.08;
  const heightF = railF * Math.sin(angle) + hookF + 4 / 3;
  const cardW = Math.max(120, Math.min(width / widthF, (height - padTop - padBottom) / heightF, 460));
  const spare = Math.max(0, width - widthF * cardW);

  return {
    cardW,
    cardH: (cardW * 4) / 3,
    hookH: cardW * hookF,
    fx: spare * (compact ? 0.5 : 0.35) + cardW * 0.54,
    fy: padTop + railF * Math.sin(angle) * cardW,
    angle,
    step: stepF * cardW,
    decay,
    behind,
    minScale,
  };
}

const firstSentence = (text = '') => {
  const clean = text.replace(/\s+/g, ' ').trim();
  const match = clean.match(/^.*?[.!?](\s|$)/);
  return (match ? match[0] : clean).trim();
};

interface DetailProduct extends Product {
  fitNote?: string;
  specifications?: string[];
}

const OrderRack = ({ products }: { products: Product[] }) => {
  const { state, dispatch } = useAppContext();
  const { discount, unitPrice } = useWholesale();
  const [searchParams, setSearchParams] = useSearchParams();

  const idOf = (p: Product) => String(p._id || p.id);
  const wanted = searchParams.get('design');
  const startIndex = Math.max(0, products.findIndex((p) => idOf(p) === wanted));

  const [index, setIndex] = useState(startIndex);
  const [detail, setDetail] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, SizeQuantities>>({});
  const [notice, setNotice] = useState('');
  const [full, setFull] = useState<Record<string, DetailProduct>>({});
  const [photo, setPhoto] = useState(0);

  // A new list (another category) starts at its first design unless the URL names one in it
  const listKey = products.map(idOf).join(',');
  const [seenKey, setSeenKey] = useState(listKey);
  if (seenKey !== listKey) {
    setSeenKey(listKey);
    setIndex(startIndex);
    setDetail(false);
  }

  const count = products.length;
  const current = products[Math.min(index, count - 1)];
  const currentId = current ? idOf(current) : '';

  const go = useCallback((next: number) => {
    const target = Math.max(0, Math.min(count - 1, next));
    if (target === index) return;
    setIndex(target);
    setNotice('');
    setPhoto(0);
  }, [count, index]);

  // Keep the selected design in the address, so it can be shared and survives a reload
  useEffect(() => {
    if (!currentId || searchParams.get('design') === currentId) return;
    const params = new URLSearchParams(searchParams);
    params.set('design', currentId);
    setSearchParams(params, { replace: true });
  }, [currentId, searchParams, setSearchParams]);

  // Measure the rack to lay the cards out
  const rackRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = rackRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Scroll over the rack moves along it; at either end the page scrolls as usual
  useEffect(() => {
    const el = rackRef.current;
    if (!el) return;
    let locked = false;
    let travel = 0;
    const onWheel = (e: WheelEvent) => {
      if (detail) return;
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const atStart = index === 0 && delta < 0;
      const atEnd = index === count - 1 && delta > 0;
      if (atStart || atEnd) return;
      e.preventDefault();
      if (locked) return;
      travel += delta;
      if (Math.abs(travel) < 30) return;
      go(index + (travel > 0 ? 1 : -1));
      travel = 0;
      locked = true;
      setTimeout(() => { locked = false; }, 360);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [index, count, detail, go]);

  // Arrow keys browse; Escape leaves the detail view
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'Escape' && detail) setDetail(false);
      if (detail) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, detail, go]);

  // Swipe on phones
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || detail) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
  };

  // The detail view needs the full product (fit note, specifications, every photo)
  useEffect(() => {
    if (!detail || !currentId || full[currentId]) return;
    let active = true;
    fetch(`${API_ENDPOINTS.PRODUCTS}/${currentId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (active && data) setFull((f) => ({ ...f, [currentId]: data })); })
      .catch(() => { /* the list data is shown instead */ });
    return () => { active = false; };
  }, [detail, currentId, full]);

  if (!current) return null;

  const layout = size.w > 0 ? computeLayout(size.w, size.h) : null;
  const shown = full[currentId] || current;
  const { title, subtitle } = splitProductName(current.name);
  const unit = unitPrice(current);
  const inStock = !current.soldOut && (current.countInStock ?? 0) > 0;
  const inOrder = state.cart
    .filter((item) => String(item.id || item._id) === currentId)
    .reduce((sum, item) => sum + (item.qty || 0), 0);
  const room = Math.max(0, (current.countInStock ?? 0) - inOrder);
  const chosen = quantities[currentId] || {};
  const chosenCount = totalPieces(chosen);
  const pad = String(count).length;
  const counter = `${String(index + 1).padStart(pad, '0')} / ${String(count).padStart(pad, '0')}`;
  const photos = (shown.images && shown.images.length ? shown.images : [shown.image]).filter(Boolean);

  const addChosen = () => {
    if (!chosenCount) return;
    addToOrder(dispatch, current, chosen, discount);
    trackAddToCart({ ...current, price: unit }, chosenCount);
    setQuantities((q) => ({ ...q, [currentId]: {} }));
    setNotice(`${pieces(chosenCount)} added to your order.`);
  };

  const specs = [
    current.materials?.[0] && ['Fabric', current.materials[0]],
    current.colors?.[0] && ['Colour', current.colors[0]],
    current.sizes?.length ? ['Sizes', current.sizes.join(', ')] : null,
  ].filter(Boolean) as [string, string][];

  const orderBlock = (
    <div className="rk-order">
      <p className="rk-price">
        <strong>{rupees(unit)}</strong> <span>per piece</span>
        {discount > 0 && <span className="rk-mrp">MRP {rupees(current.price)}</span>}
      </p>
      {inStock ? (
        <>
          <SizeQuantityPicker
            sizes={sizesOf(current)}
            value={chosen}
            onChange={(next) => { setQuantities((q) => ({ ...q, [currentId]: next })); setNotice(''); }}
            maxTotal={room}
            idPrefix={`rk-${currentId}`}
          />
          <button type="button" className="btn btn-primary rk-add" onClick={addChosen} disabled={!chosenCount}>
            {chosenCount ? `Add ${pieces(chosenCount)} · ${rupees(chosenCount * unit)}` : 'Choose pieces per size'}
          </button>
          <p className="rk-status" role="status">
            {notice || (inOrder ? `${pieces(inOrder)} of this design already in your order.` : '')}
          </p>
        </>
      ) : (
        <p className="rk-soldout">Out of stock right now.</p>
      )}
    </div>
  );

  return (
    <section className={`rk${detail ? ' is-detail' : ''}`} aria-label="Choose designs for your order">
      <div className="rk-stage">
        <div className="rk-progress" aria-hidden="true">
          <span>{String(index + 1).padStart(pad, '0')}</span>
          <div className="rk-progress-track"><span style={{ height: `${((index + 1) / count) * 100}%` }} /></div>
          <span>{String(count).padStart(pad, '0')}</span>
        </div>

        <div className="rk-rack" ref={rackRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {layout && (
            <div
              className="rk-rail"
              aria-hidden="true"
              style={{
                width: layout.cardW * 4,
                transform: `translate(${layout.fx - layout.cardW * 0.3 * Math.cos(layout.angle)}px, ${layout.fy + layout.cardW * 0.3 * Math.sin(layout.angle)}px) rotate(${-layout.angle}rad)`,
              }}
            />
          )}
          {layout && products.map((product, i) => {
            const k = i - index;
            if (k < -1 || k > layout.behind) return null;
            const name = splitProductName(product.name).title;
            let x: number;
            let y: number;
            let scale: number;
            let opacity = 1;
            if (k < 0) {
              // Leaving to the left
              x = layout.fx - layout.cardW * 1.3;
              y = layout.fy;
              scale = 0.92;
              opacity = 0;
            } else {
              const along = (layout.step * (1 - layout.decay ** k)) / (1 - layout.decay) + (detail && k > 0 ? layout.cardW * 1.2 : 0);
              x = layout.fx + along * Math.cos(layout.angle);
              y = layout.fy - along * Math.sin(layout.angle);
              scale = Math.max(layout.minScale, 1 - 0.065 * k);
              if (k === layout.behind || (detail && k > 0)) opacity = 0;
            }
            const front = k === 0;
            return (
              <button
                key={idOf(product)}
                type="button"
                className={`rk-card${front ? ' is-front' : ''}`}
                style={{
                  width: layout.cardW,
                  height: layout.hookH + layout.cardH,
                  transform: `translate(${x - layout.cardW / 2}px, ${y}px) scale(${scale})`,
                  zIndex: 100 - Math.abs(k),
                  opacity,
                  pointerEvents: opacity === 0 ? 'none' : undefined,
                }}
                tabIndex={front || k === 1 ? 0 : -1}
                aria-label={front ? `${name}: view details` : `Bring ${name} forward`}
                onClick={() => (front ? setDetail(true) : go(i))}
              >
                <svg className="rk-hook" viewBox="0 0 100 30" preserveAspectRatio="none" style={{ height: layout.hookH }} aria-hidden="true">
                  <path d="M50 2 C57 2 59 9 53 12 L50 14 L50 30" vectorEffect="non-scaling-stroke" />
                </svg>
                <span className="rk-frame">
                  <img
                    src={getImageUrl(product.images?.[0] || product.image, front ? 720 : 360)}
                    alt=""
                    loading={Math.abs(k) <= 3 ? 'eager' : 'lazy'}
                    draggable={false}
                  />
                  {k > 0 && <span className="rk-haze" style={{ opacity: Math.min(0.5, 0.07 * k) }} />}
                  {(product.soldOut || (product.countInStock ?? 0) <= 0) && <span className="rk-card-tag">Out of stock</span>}
                </span>
              </button>
            );
          })}
          <p className="rk-hint">
            {detail ? 'Back to collection returns to the rack' : (
              <>
                <span className="rk-hint-wide">Scroll or use ← → to browse · Click a design to bring it forward</span>
                <span className="rk-hint-touch">Swipe to browse · Tap a design to bring it forward</span>
              </>
            )}
          </p>
        </div>

        <div className="rk-panel">
          {!detail ? (
            <div className="rk-info" key={currentId}>
              <p className="rk-count">{counter}</p>
              <h2 className="rk-name">{title}</h2>
              <p className="rk-sub">{subtitle || current.subcategory || current.category}</p>
              <span className="rk-rule" aria-hidden="true" />
              {current.description && <p className="rk-desc">{firstSentence(current.description)}</p>}
              {specs.length > 0 && (
                <dl className="rk-specs">
                  {specs.map(([label, value]) => (
                    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                  ))}
                </dl>
              )}
              {orderBlock}
              <button type="button" className="rk-details" onClick={() => setDetail(true)}>
                View details <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="rk-detail" key={`d-${currentId}`}>
              <button type="button" className="rk-back" onClick={() => setDetail(false)}>
                Back to collection <X size={16} aria-hidden="true" />
              </button>
              <div className="rk-detail-grid">
                <div className="rk-detail-text">
                  <p className="rk-count">{counter}</p>
                  <h2 className="rk-name">{title}</h2>
                  <p className="rk-sub">{subtitle || current.subcategory || current.category}</p>
                  <span className="rk-rule" aria-hidden="true" />
                  {shown.description && <p className="rk-desc">{shown.description}</p>}
                  {shown.fitNote && <p className="rk-fit">{shown.fitNote}</p>}
                  {shown.specifications && shown.specifications.length > 0 && (
                    <dl className="rk-specs">
                      {shown.specifications.map((spec) => {
                        const [label, ...rest] = spec.split(':');
                        return rest.length ? <div key={spec}><dt>{label.trim()}</dt><dd>{rest.join(':').trim()}</dd></div> : null;
                      })}
                    </dl>
                  )}
                  {orderBlock}
                  <Link to={`/product/${currentId}`} className="rk-details">
                    Open product page <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                </div>
                <div className="rk-media">
                  <div className="rk-tabs" role="tablist" aria-label="Photos">
                    {photos.map((src, i) => (
                      <button
                        key={src}
                        type="button"
                        role="tab"
                        aria-selected={photo === i}
                        className={photo === i ? 'is-active' : undefined}
                        onClick={() => setPhoto(i)}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </button>
                    ))}
                  </div>
                  <div className="rk-photo" role="tabpanel">
                    <img src={getImageUrl(photos[Math.min(photo, photos.length - 1)], 900)} alt={`${title}, photo ${photo + 1} of ${photos.length}`} />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="rk-pager">
            <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous design">
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <span>{counter}</span>
            <button type="button" onClick={() => go(index + 1)} disabled={index === count - 1} aria-label="Next design">
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default OrderRack;
