import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { ORDER_STATUSES, formatDate, formatPrice, getErrorMessage, orderCode } from '../../utils/format.js';

export default function MyOrders() {
  const [orders, setOrders] = useState(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setOrders(null);
    api
      .get('/orders/my', { params: { status: status || undefined } })
      .then(({ data }) => setOrders(data.orders))
      .catch((err) => {
        setError(getErrorMessage(err));
        setOrders([]);
      });
  }, [status]);

  return (
    <div className="container page">
      <div className="page-header">
        <h1>My orders</h1>
        <select className="input auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="alert alert-error">{error}</div>}

      {!orders ? (
        <Spinner />
      ) : orders.length === 0 ? (
        <div className="empty">
          <h3>No orders found</h3>
          <Link to="/" className="btn btn-primary">Start shopping</Link>
        </div>
      ) : (
        <div className="order-list">
          {orders.map((o) => (
            <Link to={`/orders/${o._id}`} key={o._id} className="card order-card">
              <div>
                <strong>{orderCode(o._id)}</strong>
                <p className="muted small">{formatDate(o.createdAt, true)}</p>
              </div>
              <div className="muted small">
                {o.items.slice(0, 2).map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                {o.items.length > 2 && ` +${o.items.length - 2} more`}
              </div>
              <strong>{formatPrice(o.totalAmount)}</strong>
              <StatusBadge status={o.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
