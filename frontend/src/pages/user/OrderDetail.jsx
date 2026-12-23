import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import OrderView from '../../components/OrderView.jsx';
import { getErrorMessage } from '../../utils/format.js';

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.order))
      .catch((err) => setError(getErrorMessage(err, 'Order not found')));
  }, [id]);

  const cancel = async () => {
    if (!window.confirm('Cancel this order? This cannot be undone.')) return;
    setCancelling(true);
    try {
      const { data } = await api.patch(`/orders/${id}/cancel`);
      setOrder(data.order);
      toast.success('Order cancelled');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (error)
    return (
      <div className="container page">
        <div className="alert alert-error">{error}</div>
        <Link to="/orders">← Back to my orders</Link>
      </div>
    );
  if (!order) return <Spinner full />;

  return (
    <div className="container page">
      <Link to="/orders" className="muted">← Back to my orders</Link>
      <OrderView order={order}>
        {order.status === 'Pending' && (
          <div className="card">
            <h3>Need to change something?</h3>
            <p className="muted small">You can cancel while the order is still pending.</p>
            <button className="btn btn-danger btn-block" onClick={cancel} disabled={cancelling}>
              {cancelling ? 'Cancelling…' : 'Cancel order'}
            </button>
          </div>
        )}
      </OrderView>
    </div>
  );
}
