import { useEffect, useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { API_BASE_URL } from '../../utils/api';
import { pieces, readTerms, rupees, wholesaleUnitPrice } from '../../utils/wholesale';

// Wholesale terms for the whole store: one discount off every product's price, and
// the smallest order accepted. The server charges with these values.

const EXAMPLE_PRICES = [399, 799, 1299, 1999];

const AdminSettings = () => {
  const { dispatch } = useAppContext();
  const [discount, setDiscount] = useState('');
  const [minPieces, setMinPieces] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'saving' | 'saved' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/settings`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('load'))))
      .then((data) => {
        const terms = readTerms(data);
        if (!terms) throw new Error('load');
        setDiscount(String(terms.wholesaleDiscountPercent));
        setMinPieces(String(terms.minOrderPieces));
        setStatus('ready');
      })
      .catch(() => { setStatus('error'); setMessage('Settings could not be loaded. Refresh the page to try again.'); });
  }, []);

  const discountNumber = Number(discount);
  const minNumber = Number(minPieces);
  const valid = discount !== '' && Number.isFinite(discountNumber) && discountNumber >= 0 && discountNumber <= 90
    && Number.isInteger(minNumber) && minNumber >= 1 && minNumber <= 1000;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setStatus('saving');
    setMessage('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wholesaleDiscountPercent: discountNumber, minOrderPieces: minNumber }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Not saved');
      const terms = readTerms(data);
      if (terms) dispatch({ type: 'SET_WHOLESALE', payload: terms });
      setStatus('saved');
      setMessage('Saved. The store shows the new prices and minimum right away.');
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error && err.message !== 'Not saved' ? err.message : 'Not saved. Check the values and try again.');
    }
  };

  return (
    <div className="adm-page">
      <div className="adm-head">
        <div>
          <h1>Store settings</h1>
          <p className="adm-head-note">Wholesale terms for every product. Customers see these on the order page, and checkout charges with them.</p>
        </div>
      </div>

      <section className="adm-panel" aria-labelledby="terms-title" style={{ maxWidth: 760 }}>
        <div className="adm-panel-head">
          <h2 id="terms-title" className="adm-panel-title">Wholesale terms</h2>
        </div>
        <form onSubmit={save} className="adm-settings-form">
          <label className="adm-field">
            <span className="adm-field-label">Wholesale discount</span>
            <span className="adm-field-hint">Taken off each product's price to give the wholesale price per piece. 0 to 90.</span>
            <span className="adm-field-input">
              <input
                type="number"
                min={0}
                max={90}
                step={0.5}
                value={discount}
                onChange={(e) => { setDiscount(e.target.value); setStatus('ready'); }}
                disabled={status === 'loading'}
                required
              />
              <span>%</span>
            </span>
          </label>

          <label className="adm-field">
            <span className="adm-field-label">Minimum order</span>
            <span className="adm-field-hint">Pieces in total, across any designs and sizes. 1 to 1000.</span>
            <span className="adm-field-input">
              <input
                type="number"
                min={1}
                max={1000}
                step={1}
                value={minPieces}
                onChange={(e) => { setMinPieces(e.target.value); setStatus('ready'); }}
                disabled={status === 'loading'}
                required
              />
              <span>pieces</span>
            </span>
          </label>

          {valid && (
            <div className="adm-preview">
              <p className="adm-field-label">How prices will look</p>
              <table className="adm-table">
                <thead>
                  <tr><th scope="col">Product price</th><th scope="col" className="num">Wholesale, per piece</th><th scope="col" className="num">{pieces(minNumber)}</th></tr>
                </thead>
                <tbody>
                  {EXAMPLE_PRICES.map((price) => {
                    const unit = wholesaleUnitPrice(price, discountNumber);
                    return (
                      <tr key={price}>
                        <td>{rupees(price)}</td>
                        <td className="num">{rupees(unit)}</td>
                        <td className="num">{rupees(unit * minNumber)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="adm-form-actions">
            <button type="submit" className="adm-btn" disabled={!valid || status === 'saving' || status === 'loading'}>
              {status === 'saving' ? 'Saving…' : 'Save terms'}
            </button>
            {message && (
              <span className={status === 'error' ? 'adm-status-failed' : 'adm-status-saved'} role={status === 'error' ? 'alert' : 'status'}>
                {message}
              </span>
            )}
          </div>
        </form>
      </section>
    </div>
  );
};

export default AdminSettings;
