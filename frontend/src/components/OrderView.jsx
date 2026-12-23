import { Link } from 'react-router-dom';
import ProductImage from './ProductImage.jsx';
import StatusBadge from './StatusBadge.jsx';
import { formatDate, formatPrice, orderCode } from '../utils/format.js';

const STEPS = ['Pending', 'Processing', 'Shipped', 'Delivered'];

export function OrderProgress({ status }) {
  if (status === 'Cancelled') return <div className="alert alert-error">This order was cancelled.</div>;
  const current = STEPS.indexOf(status);
  return (
    <ol className="progress">
      {STEPS.map((s, i) => (
        <li key={s} className={i <= current ? 'done' : ''}>
          <span className="dot">{i < current ? '✓' : i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  );
}

// Shared order detail layout used by the customer and admin pages.
export default function OrderView({ order, productLinkBase = '/products', children }) {
  const a = order.shippingAddress;
  return (
    <>
      <div className="page-header">
        <div>
          <h1>Order {orderCode(order._id)}</h1>
          <p className="muted">Placed on {formatDate(order.createdAt, true)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <OrderProgress status={order.status} />

      <div className="cart-layout">
        <div className="card">
          <h3>Items</h3>
          {order.items.map((i, idx) => (
            <div className="cart-row" key={idx}>
              <ProductImage src={i.image} alt={i.name} className="thumb" />
              <div className="cart-info">
                {i.product ? <Link to={`${productLinkBase}/${i.product}`}>{i.name}</Link> : i.name}
                <span className="muted small">{formatPrice(i.price)} × {i.quantity}</span>
              </div>
              <strong className="cart-subtotal">{formatPrice(i.price * i.quantity)}</strong>
            </div>
          ))}
          <div className="summary-line total"><span>Total</span><span>{formatPrice(order.totalAmount)}</span></div>
        </div>

        <div>
          <div className="card">
            <h3>Shipping</h3>
            <p>
              <strong>{a.fullName}</strong><br />
              {a.street}<br />
              {a.city} {a.postalCode}<br />
              {a.country}<br />
              📞 {a.phone}
            </p>
            <p className="muted small">Payment: {order.paymentMethod}</p>
          </div>
          {children}
          <div className="card">
            <h3>History</h3>
            <ul className="timeline">
              {[...order.statusHistory].reverse().map((h, idx) => (
                <li key={idx}>
                  <StatusBadge status={h.status} />
                  <span className="muted small">{formatDate(h.changedAt, true)}</span>
                  {h.note && <p className="small">{h.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
