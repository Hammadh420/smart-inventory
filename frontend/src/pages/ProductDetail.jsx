import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client.js';
import Spinner from '../components/Spinner.jsx';
import ProductImage from '../components/ProductImage.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPrice, getErrorMessage } from '../utils/format.js';

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, items } = useCart();
  const { isAdmin } = useAuth();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/products/${id}`)
      .then(({ data }) => setProduct(data.product))
      .catch((err) => setError(getErrorMessage(err, 'Product not found')));
  }, [id]);

  if (error)
    return (
      <div className="container page">
        <div className="alert alert-error">{error}</div>
        <Link to="/">← Back to shop</Link>
      </div>
    );
  if (!product) return <Spinner full />;

  const inCart = items.find((i) => i.productId === product._id)?.quantity || 0;
  const available = Math.max(product.quantity - inCart, 0);

  const add = (goToCart = false) => {
    addToCart(product, qty);
    toast.success(`${qty} × ${product.name} added to cart`);
    setQty(1);
    if (goToCart) navigate('/cart');
  };

  return (
    <div className="container page">
      <Link to="/" className="muted">← Back to shop</Link>
      <div className="product-detail card">
        <div className="product-detail-img">
          <ProductImage src={product.image?.url} alt={product.name} />
        </div>
        <div className="product-detail-info">
          <span className="muted">{product.category?.name}</span>
          <h1>{product.name}</h1>
          <p className="price-lg">{formatPrice(product.price)}</p>
          <p className={product.quantity > 0 ? 'text-success' : 'text-danger'}>
            {product.quantity > 0 ? `${product.quantity} in stock` : 'Out of stock'}
          </p>
          <p className="description">{product.description}</p>

          {!isAdmin && product.quantity > 0 && (
            <>
              <div className="qty-row">
                <span>Quantity</span>
                <div className="qty-control">
                  <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease">−</button>
                  <span>{qty}</span>
                  <button onClick={() => setQty((q) => Math.min(available, q + 1))} disabled={qty >= available} aria-label="Increase">+</button>
                </div>
              </div>
              {inCart > 0 && <p className="muted small">You already have {inCart} in your cart.</p>}
              <div className="btn-row">
                <button className="btn btn-outline" disabled={available < 1} onClick={() => add(false)}>
                  Add to cart
                </button>
                <button className="btn btn-primary" disabled={available < 1} onClick={() => add(true)}>
                  Buy now
                </button>
              </div>
            </>
          )}
          {isAdmin && (
            <Link to={`/admin/products/${product._id}/edit`} className="btn btn-outline">
              Edit in admin panel
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
