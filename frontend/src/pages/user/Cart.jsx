import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { formatPrice } from '../../utils/format.js';

export default function Cart() {
  const { items, updateQuantity, removeFromCart, clearCart, total, count } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="container page center-page">
        <div className="big-icon">🛒</div>
        <h2>Your cart is empty</h2>
        <Link to="/" className="btn btn-primary">Browse products</Link>
      </div>
    );
  }

  const checkout = () => (user ? navigate('/checkout') : navigate('/login', { state: { from: '/checkout' } }));

  return (
    <div className="container page">
      <h1>Shopping cart</h1>
      <div className="cart-layout">
        <div className="card">
          {items.map((item) => (
            <div className="cart-row" key={item.productId}>
              <ProductImage src={item.image} alt={item.name} className="thumb" />
              <div className="cart-info">
                <Link to={`/products/${item.productId}`}><strong>{item.name}</strong></Link>
                <span className="muted small">{formatPrice(item.price)} each</span>
              </div>
              <div className="qty-control">
                <button onClick={() => updateQuantity(item.productId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity">−</button>
                <span>{item.quantity}</span>
                <button onClick={() => updateQuantity(item.productId, item.quantity + 1)} disabled={item.quantity >= item.stock} aria-label="Increase quantity">+</button>
              </div>
              <strong className="cart-subtotal">{formatPrice(item.price * item.quantity)}</strong>
              <button className="icon-btn" onClick={() => removeFromCart(item.productId)} aria-label={`Remove ${item.name}`} title="Remove">
                ✕
              </button>
            </div>
          ))}
          <div className="cart-actions">
            <Link to="/">← Continue shopping</Link>
            <button className="btn btn-outline btn-sm" onClick={clearCart}>Clear cart</button>
          </div>
        </div>

        <div className="card summary">
          <h3>Order summary</h3>
          <div className="summary-line"><span>Items</span><span>{count}</span></div>
          <div className="summary-line"><span>Shipping</span><span>Free</span></div>
          <div className="summary-line total"><span>Total</span><span>{formatPrice(total)}</span></div>
          <button className="btn btn-primary btn-block" onClick={checkout}>
            {user ? 'Proceed to checkout' : 'Log in to checkout'}
          </button>
        </div>
      </div>
    </div>
  );
}
