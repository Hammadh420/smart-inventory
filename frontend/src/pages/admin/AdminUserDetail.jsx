import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { formatDate, formatPrice, getErrorMessage, orderCode } from '../../utils/format.js';

export default function AdminUserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = () =>
    api
      .get(`/admin/users/${id}`)
      .then(({ data }) => setData(data))
      .catch((err) => setError(getErrorMessage(err, 'User not found')));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (error)
    return (
      <>
        <div className="alert alert-error">{error}</div>
        <Link to="/admin/users">← Back to users</Link>
      </>
    );
  if (!data) return <Spinner />;

  const { user, orders, stats } = data;
  const a = user.address || {};
  const isAdminUser = user.role === 'admin';

  const toggle = async () => {
    try {
      const res = await api.patch(`/admin/users/${id}/status`, { isActive: !user.isActive });
      toast.success(res.data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    if (!window.confirm(`Permanently delete ${user.name}? Their past orders are kept.`)) return;
    try {
      await api.delete(`/admin/users/${id}`);
      toast.success('User deleted');
      navigate('/admin/users');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <Link to="/admin/users" className="muted">← Back to users</Link>
      <div className="page-header">
        <h1>{user.name}</h1>
        <span className={`badge ${user.isActive ? 'badge-delivered' : 'badge-cancelled'}`}>
          {user.isActive ? 'Active' : 'Deactivated'}
        </span>
      </div>

      <div className="dash-grid">
        <div className="card">
          <h3>Details</h3>
          <dl className="info-list">
            <dt>Email</dt><dd>{user.email}</dd>
            <dt>Phone</dt><dd>{user.phone || '—'}</dd>
            <dt>Address</dt>
            <dd>{[a.street, a.city, a.postalCode, a.country].filter(Boolean).join(', ') || '—'}</dd>
            <dt>Role</dt><dd className="capitalize">{user.role}</dd>
            <dt>Email verified</dt><dd>{user.isVerified ? 'Yes' : 'No'}</dd>
            <dt>Joined</dt><dd>{formatDate(user.createdAt, true)}</dd>
          </dl>
        </div>
        <div className="card">
          <h3>Activity</h3>
          <div className="stat-grid two">
            <div className="stat-card"><span>Orders</span><strong>{stats.orderCount}</strong></div>
            <div className="stat-card"><span>Total spent</span><strong>{formatPrice(stats.totalSpent)}</strong></div>
          </div>
          {!isAdminUser && (
            <div className="btn-row">
              <button className="btn btn-outline" onClick={toggle}>{user.isActive ? 'Deactivate account' : 'Activate account'}</button>
              <button className="btn btn-danger" onClick={remove}>Delete account</button>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Order history</h3>
        {orders.length === 0 ? (
          <p className="muted">No orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td><Link to={`/admin/orders/${o._id}`}>{orderCode(o._id)}</Link></td>
                    <td>{formatDate(o.createdAt, true)}</td>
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
    </>
  );
}
