import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate, formatPrice, getErrorMessage, orderCode } from '../../utils/format.js';

const STATUS_COLORS = {
  Pending: '#f59e0b',
  Processing: '#3b82f6',
  Shipped: '#8b5cf6',
  Delivered: '#16a34a',
  Cancelled: '#dc2626',
};

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then(({ data }) => setData(data))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <Spinner />;

  const { counts, ordersByStatus, sales, topProducts, recentOrders, lowStock } = data;
  const maxRevenue = Math.max(...sales.last7Days.map((d) => d.revenue), 1);

  const cards = [
    { label: 'Registered users', value: counts.totalUsers, sub: `${counts.activeUsers} active`, to: '/admin/users' },
    { label: 'Products', value: counts.totalProducts, sub: `${counts.outOfStock} out of stock`, to: '/admin/products' },
    { label: 'Total orders', value: counts.totalOrders, sub: `${counts.totalCategories} categories`, to: '/admin/orders' },
    { label: 'Pending orders', value: counts.pendingOrders, tone: 'warning', to: '/admin/orders?status=Pending' },
    { label: 'Completed orders', value: counts.completedOrders, tone: 'success', to: '/admin/orders?status=Delivered' },
    { label: 'Cancelled orders', value: counts.cancelledOrders, tone: 'danger', to: '/admin/orders?status=Cancelled' },
  ];

  return (
    <>
      <h1>Dashboard</h1>

      <div className="stat-grid">
        {cards.map((c) => (
          <Link to={c.to} key={c.label} className={`stat-card ${c.tone || ''}`}>
            <span>{c.label}</span>
            <strong>{c.value}</strong>
            {c.sub && <small className="muted">{c.sub}</small>}
          </Link>
        ))}
      </div>

      <div className="stat-grid three">
        <div className="stat-card"><span>Total revenue</span><strong>{formatPrice(sales.totalRevenue)}</strong><small className="muted">excluding cancelled</small></div>
        <div className="stat-card"><span>Items sold</span><strong>{sales.itemsSold}</strong></div>
        <div className="stat-card"><span>Average order value</span><strong>{formatPrice(sales.averageOrderValue)}</strong></div>
      </div>

      <div className="dash-grid">
        <div className="card">
          <h3>Sales — last 7 days</h3>
          <div className="bar-chart">
            {sales.last7Days.map((d) => (
              <div className="bar-col" key={d.date} title={`${d.date}: ${formatPrice(d.revenue)} (${d.orders} orders)`}>
                <span className="bar-value">{d.revenue > 0 ? Math.round(d.revenue).toLocaleString() : ''}</span>
                <div className="bar" style={{ height: `${(d.revenue / maxRevenue) * 100}%` }} />
                <span className="bar-label">{new Date(d.date).toLocaleDateString('en-GB', { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3>Orders by status</h3>
          {Object.entries(ordersByStatus).map(([status, n]) => (
            <div key={status} className="status-row">
              <span>{status}</span>
              <div className="status-track">
                <div
                  className="status-fill"
                  style={{
                    width: `${counts.totalOrders ? (n / counts.totalOrders) * 100 : 0}%`,
                    background: STATUS_COLORS[status],
                  }}
                />
              </div>
              <strong>{n}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="dash-grid">
        <div className="card">
          <div className="card-header">
            <h3>Recent orders</h3>
            <Link to="/admin/orders">View all</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o._id}>
                      <td><Link to={`/admin/orders/${o._id}`}>{orderCode(o._id)}</Link></td>
                      <td>{o.user?.name || 'Deleted user'}</td>
                      <td>{formatDate(o.createdAt)}</td>
                      <td>{formatPrice(o.totalAmount)}</td>
                      <td><StatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div>
          <div className="card">
            <h3>Top products</h3>
            {topProducts.length === 0 ? (
              <p className="muted">No sales yet.</p>
            ) : (
              <ol className="ranked">
                {topProducts.map((p) => (
                  <li key={p._id || p.name}>
                    <span>{p.name}</span>
                    <span className="muted small">{p.unitsSold} sold · {formatPrice(p.revenue)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="card">
            <h3>Low stock (≤ 5)</h3>
            {lowStock.length === 0 ? (
              <p className="muted">All products are well stocked.</p>
            ) : (
              <ul className="ranked">
                {lowStock.map((p) => (
                  <li key={p._id}>
                    <Link to={`/admin/products/${p._id}/edit`}>{p.name}</Link>
                    <span className={p.quantity === 0 ? 'text-danger' : 'text-warning'}>{p.quantity} left</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
