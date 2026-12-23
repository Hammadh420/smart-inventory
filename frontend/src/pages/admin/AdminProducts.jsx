import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import Pagination from '../../components/Pagination.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { formatPrice, getErrorMessage } from '../../utils/format.js';

export default function AdminProducts() {
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ search: '', category: '', stock: '', sort: 'newest' });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search.trim()), 350);
    return () => clearTimeout(t);
  }, [filters.search]);

  const load = useCallback(() => {
    setData(null);
    api
      .get('/products', {
        params: {
          search: debouncedSearch || undefined,
          category: filters.category || undefined,
          stock: filters.stock || undefined,
          sort: filters.sort,
          page,
          limit: 15,
        },
      })
      .then(({ data }) => setData(data))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setData({ products: [], pages: 1, total: 0 });
      });
  }, [debouncedSearch, filters.category, filters.stock, filters.sort, page]);

  useEffect(load, [load]);

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/products/${p._id}`);
      toast.success('Product deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <div className="page-header">
        <h1>Products</h1>
        <Link to="/admin/products/new" className="btn btn-primary">+ Add product</Link>
      </div>

      <div className="filters four">
        <input className="input" type="search" placeholder="Search by name…" value={filters.search} onChange={(e) => setFilter('search', e.target.value)} aria-label="Search" />
        <select className="input" value={filters.category} onChange={(e) => setFilter('category', e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select className="input" value={filters.stock} onChange={(e) => setFilter('stock', e.target.value)} aria-label="Stock">
          <option value="">Any stock</option>
          <option value="in">In stock</option>
          <option value="low">Low stock (≤ 5)</option>
          <option value="out">Out of stock</option>
        </select>
        <select className="input" value={filters.sort} onChange={(e) => setFilter('sort', e.target.value)} aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="name">Name A–Z</option>
          <option value="price_asc">Price ↑</option>
          <option value="price_desc">Price ↓</option>
          <option value="stock_asc">Stock ↑</option>
        </select>
      </div>

      {!data ? (
        <Spinner />
      ) : data.products.length === 0 ? (
        <div className="empty"><h3>No products match</h3></div>
      ) : (
        <div className="card">
          <p className="muted small">{data.total} product(s)</p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th className="right">Actions</th></tr>
              </thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p._id}>
                    <td><ProductImage src={p.image?.url} alt={p.name} className="thumb-sm" /></td>
                    <td><Link to={`/products/${p._id}`}>{p.name}</Link></td>
                    <td>{p.category?.name || '—'}</td>
                    <td>{formatPrice(p.price)}</td>
                    <td>
                      <span className={p.quantity === 0 ? 'text-danger' : p.quantity <= 5 ? 'text-warning' : ''}>
                        {p.quantity}
                      </span>
                    </td>
                    <td className="right nowrap">
                      <Link to={`/admin/products/${p._id}/edit`} className="btn btn-outline btn-sm">Edit</Link>{' '}
                      <button className="btn btn-danger btn-sm" onClick={() => remove(p)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={data.pages} onChange={setPage} />
        </div>
      )}
    </>
  );
}
