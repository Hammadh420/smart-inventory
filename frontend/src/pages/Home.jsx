import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client.js';
import ProductCard from '../components/ProductCard.jsx';
import Spinner from '../components/Spinner.jsx';
import Pagination from '../components/Pagination.jsx';
import { getErrorMessage } from '../utils/format.js';

export default function Home() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const page = Number(params.get('page')) || 1;

  const [searchInput, setSearchInput] = useState(search);
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ products: [], pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const updateParams = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories)).catch(() => {});
  }, []);

  useEffect(() => setSearchInput(search), [search]);

  // Debounce typing into the search box.
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput.trim() !== search) updateParams({ search: searchInput.trim() });
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get('/products', { params: { search, category, sort, page, limit: 12 } })
      .then(({ data }) => setData(data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [search, category, sort, page]);

  return (
    <div className="container page">
      <section className="hero">
        <h1>Shop our inventory</h1>
        <p className="muted">Browse products, add them to your cart and get email updates on every order.</p>
      </section>

      <div className="filters">
        <input
          className="input"
          type="search"
          placeholder="Search products by name…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="Search products"
        />
        <select className="input" value={sort} onChange={(e) => updateParams({ sort: e.target.value })} aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>

      <div className="chips">
        <button className={`chip ${!category ? 'active' : ''}`} onClick={() => updateParams({ category: '' })}>
          All
        </button>
        {categories.map((c) => (
          <button
            key={c._id}
            className={`chip ${category === c._id ? 'active' : ''}`}
            onClick={() => updateParams({ category: c._id })}
          >
            {c.name} <span className="muted">({c.productCount})</span>
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : data.products.length === 0 ? (
        <div className="empty">
          <h3>No products found</h3>
          <p className="muted">Try a different search or category.</p>
        </div>
      ) : (
        <>
          <p className="muted small">{data.total} product(s)</p>
          <div className="product-grid">
            {data.products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
          <Pagination page={page} pages={data.pages} onChange={(p) => updateParams({ page: String(p) })} />
        </>
      )}
    </div>
  );
}
