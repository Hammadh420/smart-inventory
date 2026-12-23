import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { count, clearCart } = useCart();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    clearCart();
    setOpen(false);
    navigate('/login');
  };

  const close = () => setOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={close}>
          <span className="brand-logo">S</span> Smart Inventory
        </Link>

        <button className="nav-toggle" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
          ☰
        </button>

        <nav className={`nav-links ${open ? 'open' : ''}`}>
          <NavLink to="/" end onClick={close}>Shop</NavLink>
          {!isAdmin && (
            <NavLink to="/cart" onClick={close}>
              Cart {count > 0 && <span className="cart-count">{count}</span>}
            </NavLink>
          )}
          {user ? (
            <>
              {isAdmin ? (
                <NavLink to="/admin" onClick={close}>Admin Panel</NavLink>
              ) : (
                <>
                  <NavLink to="/dashboard" onClick={close}>Dashboard</NavLink>
                  <NavLink to="/orders" onClick={close}>My Orders</NavLink>
                </>
              )}
              <NavLink to="/profile" onClick={close}>Profile</NavLink>
              <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={close}>Login</NavLink>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={close}>Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
