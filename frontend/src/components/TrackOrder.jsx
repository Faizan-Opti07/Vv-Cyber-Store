import { useEffect, useState } from 'react';
import { trackOrder } from '../api/client';
import { useStore } from '../context/StoreContext';
import useLockBody from '../hooks/useLockBody';
import { money } from '../utils/format';

const STAGES = [
  ['PENDING', 'Received'],
  ['CONFIRMED', 'Confirmed'],
  ['DELIVERED', 'Delivered'],
];
const day = (iso) => new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

export default function TrackOrder({ open, onClose }) {
  const { state } = useStore();
  const [number, setNumber] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState(null);
  useLockBody(open, onClose);

  // Start with the newest order placed in this browser, if there is one.
  useEffect(() => {
    if (!open) return;
    const latest = state.orders[0];
    setNumber(latest?.number || '');
    setEmail(latest?.email || '');
    setError('');
    setOrder(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    const n = number.trim().toUpperCase();
    const mail = email.trim();
    if (!n || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) {
      setError('Enter your order number and the email you ordered with.');
      return;
    }
    setBusy(true);
    setError('');
    setOrder(null);
    try {
      setOrder(await trackOrder(n, mail));
    } catch (err) {
      setError(err.offline ? 'Live tracking needs the store server, and it is offline right now. Please try again later.' : err.message);
    } finally {
      setBusy(false);
    }
  };

  const stage = order ? STAGES.findIndex(([id]) => id === order.status) : -1;

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="track" role="dialog" aria-modal="true" aria-labelledby="track-title">
        <button type="button" className="close-btn" onClick={onClose} aria-label="Close">×</button>
        <span className="eyebrow eyebrow-dark">Order tracking</span>
        <h2 id="track-title">Where is my order?</h2>
        <form onSubmit={submit} noValidate>
          <label className="field">
            <span>Order number</span>
            <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="VOID-12345" autoComplete="off" autoFocus />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@university.edu" autoComplete="email" />
          </label>
          {error && <p className="field-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary block" disabled={busy}>{busy ? 'Looking…' : 'Track order'}</button>
        </form>

        {order && (
          <div className="track-result" role="status">
            <ol className="track-steps">
              {STAGES.map(([id, label], i) => (
                <li key={id} className={i <= stage ? 'is-done' : ''} aria-current={i === stage ? 'step' : undefined}>{label}</li>
              ))}
            </ol>
            <p><strong>{order.orderNumber}</strong> · placed {day(order.createdAt)}{order.city ? ` · going to ${order.city}` : ''}</p>
            <ul>
              {order.items.map((it, i) => <li key={i}><span>{it.quantity} × {it.name}</span></li>)}
            </ul>
            <p className="track-total"><span>Total</span><strong>{money(order.total)}</strong></p>
          </div>
        )}
      </div>
    </div>
  );
}
