import { totalPieces, type SizeQuantities } from '../utils/orderLines';
import './SizeQuantityPicker.css';

const MAX_PER_SIZE = 500;

interface PickerProps {
  sizes: string[];
  value: SizeQuantities;
  onChange: (next: SizeQuantities) => void;
  // Pieces in stock for the whole design
  maxTotal: number;
  idPrefix: string;
}

const SizeQuantityPicker = ({ sizes, value, onChange, maxTotal, idPrefix }: PickerProps) => {
  const total = totalPieces(value);
  const room = Math.max(0, maxTotal - total);

  const set = (size: string, qty: number) => {
    const current = value[size] || 0;
    const capped = Math.max(0, Math.min(MAX_PER_SIZE, qty, current + room));
    const next = { ...value, [size]: capped };
    if (!capped) delete next[size];
    onChange(next);
  };

  const oneOfEach = () => {
    if (sizes.length > maxTotal) return;
    onChange(Object.fromEntries(sizes.map((size) => [size, Math.max(1, value[size] || 0)])));
  };

  return (
    <div className="sq">
      <div className="sq-grid" role="group" aria-label="Pieces per size">
        {sizes.map((size) => {
          const qty = value[size] || 0;
          const label = size || 'Pieces';
          const inputId = `${idPrefix}-${size || 'qty'}`;
          return (
            <div key={size} className={`sq-row${qty ? ' has-qty' : ''}`}>
              <label className="sq-size" htmlFor={inputId}>{label}</label>
              <div className="sq-stepper">
                <button type="button" onClick={() => set(size, qty - 1)} disabled={qty === 0} aria-label={`One less in ${label}`}>−</button>
                <input
                  id={inputId}
                  inputMode="numeric"
                  value={qty || ''}
                  placeholder="0"
                  onChange={(e) => set(size, Number(e.target.value.replace(/\D/g, '')) || 0)}
                  aria-label={`Pieces in ${label}`}
                />
                <button type="button" onClick={() => set(size, qty + 1)} disabled={room === 0} aria-label={`One more in ${label}`}>+</button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="sq-actions">
        {sizes.length > 1 && (
          <button type="button" className="sq-link" onClick={oneOfEach} disabled={sizes.length > maxTotal}>
            1 of each size
          </button>
        )}
        {total > 0 && (
          <button type="button" className="sq-link" onClick={() => onChange({})}>Clear</button>
        )}
        {room === 0 && total > 0 && <span className="sq-note">All {maxTotal} pieces in stock selected</span>}
      </div>
    </div>
  );
};

export default SizeQuantityPicker;
