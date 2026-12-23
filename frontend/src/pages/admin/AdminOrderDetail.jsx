import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import OrderView from '../../components/OrderView.jsx';
import { ORDER_STATUSES, getErrorMessage } from '../../utils/format.js';

export default function AdminOrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then(({ data }) => {
        setOrder(data.order);
        setStatus(data.order.status);
      })
      .catch((err) => setError(getErrorMessage(err, 'Order not found')));
  }, [id]);

  const update = async (e) => {
    e.preventDefault();
    if (status === order.status) return toast.error('Choose a different status');
    if (status === 'Cancelled' && !window.confirm('Cancel this order? Stock will be returned to inventory.')) return;
    setSaving(true);
    try {
      const { data } = await api.patch(`/orders/${id}/status`, { status, note });
      setOrder({ ...data.order, user: order.user });
      setNote('');
      toast.success(`${data.message}${data.emailSent ? ' · customer notified by email' : ''}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (error)
    return (
      <>
        <div className="alert alert-error">{error}</div>
        <Link to="/admin/orders">← Back to orders</Link>
      </>
    );
  if (!order) return <Spinner />;

  const locked = ['Delivered', 'Cancelled'].includes(order.status);

  return (
    <>
      <Link to="/admin/orders" className="muted">← Back to orders</Link>
      <OrderView order={order}>
        <div className="card">
          <h3>Customer</h3>
          {order.user ? (
            <p>
              <Link to={`/admin/users/${order.user._id}`}><strong>{order.user.name}</strong></Link><br />
              {order.user.email}<br />
              {order.user.phone && <>{order.user.phone}<br /></>}
              {!order.user.isActive && <span className="badge badge-cancelled">Deactivated</span>}
            </p>
          ) : (
            <p className="muted">This customer account was deleted.</p>
          )}
        </div>

        <form className="card" onSubmit={update}>
          <h3>Update status</h3>
          {locked ? (
            <p className="muted small">This order is {order.status.toLowerCase()} and can no longer be changed.</p>
          ) : (
            <>
              <label className="field">
                <span>Status</span>
                <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
                  {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Note to customer (optional)</span>
                <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Tracking number TCS-12345" />
              </label>
              <button className="btn btn-primary btn-block" disabled={saving || status === order.status}>
                {saving ? 'Updating…' : 'Update & notify customer'}
              </button>
            </>
          )}
        </form>
      </OrderView>
    </>
  );
}
