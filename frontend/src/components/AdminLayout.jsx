import { NavLink, Outlet } from 'react-router-dom';

const links = [
  { to: '/admin', label: 'Dashboard', icon: '▦', end: true },
  { to: '/admin/products', label: 'Products', icon: '◫' },
  { to: '/admin/categories', label: 'Categories', icon: '◇' },
  { to: '/admin/orders', label: 'Orders', icon: '☰' },
  { to: '/admin/users', label: 'Users', icon: '◉' },
];

export default function AdminLayout() {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <p className="sidebar-title">Admin Panel</p>
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end} className="sidebar-link">
            <span className="sidebar-icon">{l.icon}</span>
            {l.label}
          </NavLink>
        ))}
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
