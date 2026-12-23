import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import ProductImage from './ProductImage.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatPrice } from '../utils/format.js';

export default function ProductCard({ product }) {
  const { addToCart, items } = useCart();
  const inCart = items.find((i) => i.productId === product._id);
  const soldOut = product.quantity <= 0;
  const maxed = inCart && inCart.quantity >= product.quantity;

  const add = () => {
    addToCart(product, 1);
    toast.success(`${product.name} added to cart`);
  };

  return (
    <div className="card product-card">
      <Link to={`/products/${product._id}`} className="product-card-img">
        <ProductImage src={product.image?.url} alt={product.name} />
        {soldOut && <span className="ribbon">Out of stock</span>}
      </Link>
      <div className="product-card-body">
        <span className="muted small">{product.category?.name || 'Uncategorized'}</span>
        <Link to={`/products/${product._id}`} className="product-card-title">
          {product.name}
        </Link>
        <div className="product-card-footer">
          <strong>{formatPrice(product.price)}</strong>
          <button className="btn btn-primary btn-sm" onClick={add} disabled={soldOut || maxed}>
            {soldOut ? 'Sold out' : maxed ? 'Max in cart' : 'Add to cart'}
          </button>
        </div>
      </div>
    </div>
  );
}
