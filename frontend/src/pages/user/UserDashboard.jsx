import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import Spinner from '../../components/Spinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate, formatPrice, orderCode } from '../../utils/format.js';

export default function UserDashboard() {
  const { user } = useAuth();
  const { count } = useCart();
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    api.get('/orders/my').then(({ data }) => setOrders(data.orders)).catch(() => setOrders([]));
  }, []);

  if (!orders) return <Spinner full />;

  const active = orders.filter((o) => ['Pending', 'Processing', 'Shipped'].includes(o.status)).length;
  const delivered = orders.filter((o) => o.status === 'Delivered').length;
  const spent = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.totalAmount, 0);

  return (
    <div className="container page">
      <h1>Hello, {user.name.split(' ')[0]} 👋</h1>
      <p className="muted">Here's an overview of your account.</p>

      <div className="stat-grid">
        <div className="stat-card"><span>Total orders</span><strong>{orders.length}</strong></div>
        <div className="stat-card"><span>In progress</span><strong>{active}</strong></div>
        <div className="stat-card"><span>Delivered</span><strong>{delivered}</strong></div>
        <div className="stat-card"><span>Total spent</span><strong>{formatPrice(spent)}</strong></div>
      </div>

      <div className="btn-row">
        <Link to="/" className="btn btn-primary">Browse products</Link>
        <Link to="/cart" className="btn btn-outline">Cart ({count})</Link>
        <Link to="/profile" className="btn btn-outline">Edit profile</Link>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Recent orders</h3>
          <Link to="/orders">View all</Link>
        </div>
        {orders.length === 0 ? (
          <p className="muted">You haven't placed any orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {orders.slice(0, 5).map((o) => (
                  <tr key={o._id}>
                    <td><Link to={`/orders/${o._id}`}>{orderCode(o._id)}</Link></td>
                    <td>{formatDate(o.createdAt)}</td>
                    <td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td>{formatPrice(o.totalAmount)}</td>
                    <td><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
