import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { formatPrice, getErrorMessage } from '../../utils/format.js';

export default function Checkout() {
  const { user } = useAuth();
  const { items, total, clearCart } = useCart();
  const navigate = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: user?.address?.street || '',
    city: user?.address?.city || '',
    postalCode: user?.address?.postalCode || '',
    country: user?.address?.country || '',
  });

  if (items.length === 0) return <Navigate to="/cart" replace />;
  if (user?.role === 'admin') {
    return (
      <div className="container page">
        <div className="alert alert-error">Admin accounts cannot place orders. Log in as a customer.</div>
      </div>
    );
  }

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const placeOrder = async (e) => {
    e.preventDefault();
    setPlacing(true);
    setError('');
    try {
      const { data } = await api.post('/orders', {
        items: items.map((i) => ({ product: i.productId, quantity: i.quantity })),
        shippingAddress: form,
      });
      clearCart();
      toast.success(
        data.emailSent ? 'Order placed! A confirmation email is on its way.' : 'Order placed successfully!'
      );
      navigate(`/orders/${data.order._id}`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not place order'));
    } finally {
      setPlacing(false);
    }
  };

  const field = (name, label, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input className="input" name={name} value={form[name]} onChange={onChange} {...props} />
    </label>
  );

  return (
    <div className="container page">
      <h1>Checkout</h1>
      <form className="cart-layout" onSubmit={placeOrder}>
        <div className="card">
          <h3>Shipping details</h3>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-grid">
            {field('fullName', 'Full name', { required: true })}
            {field('phone', 'Phone', { required: true, type: 'tel' })}
          </div>
          {field('street', 'Street address', { required: true })}
          <div className="form-grid three">
            {field('city', 'City', { required: true })}
            {field('postalCode', 'Postal code')}
            {field('country', 'Country', { required: true })}
          </div>
          <div className="alert alert-info">Payment method: <strong>Cash on Delivery</strong></div>
        </div>

        <div className="card summary">
          <h3>Your order</h3>
          {items.map((i) => (
            <div className="summary-line" key={i.productId}>
              <span>{i.name} × {i.quantity}</span>
              <span>{formatPrice(i.price * i.quantity)}</span>
            </div>
          ))}
          <div className="summary-line total">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
          <button className="btn btn-primary btn-block" disabled={placing}>
            {placing ? 'Placing order…' : 'Place order'}
          </button>
        </div>
      </form>
    </div>
  );
}
