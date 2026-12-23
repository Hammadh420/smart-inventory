import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Pagination from '../../components/Pagination.jsx';
import { ORDER_STATUSES, formatDate, formatPrice, getErrorMessage, orderCode } from '../../utils/format.js';

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState(params.get('search') || '');
  const [query, setQuery] = useState(params.get('search') || '');
  const [data, setData] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setData(null);
    api
      .get('/orders', { params: { status: status || undefined, search: query || undefined, page, limit: 15 } })
      .then(({ data }) => setData(data))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setData({ orders: [], pages: 1, total: 0 });
      });
  }, [status, query, page]);

  const set = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  return (
    <>
      <h1>Orders</h1>

      <div className="chips">
        <button className={`chip ${!status ? 'active' : ''}`} onClick={() => set({ status: '' })}>All</button>
        {ORDER_STATUSES.map((s) => (
          <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => set({ status: s })}>{s}</button>
        ))}
      </div>
      <div className="filters">
        <input
          className="input"
          type="search"
          placeholder="Search by order code, customer name or email…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            if (page !== 1) set({ page: '' });
          }}
          aria-label="Search orders"
        />
      </div>

      {!data ? (
        <Spinner />
      ) : data.orders.length === 0 ? (
        <div className="empty"><h3>No orders found</h3></div>
      ) : (
        <div className="card">
          <p className="muted small">{data.total} order(s)</p>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o._id}>
                    <td><Link to={`/admin/orders/${o._id}`}><strong>{orderCode(o._id)}</strong></Link></td>
                    <td>
                      {o.user ? (
                        <>
                          {o.user.name}
                          <br />
                          <span className="muted small">{o.user.email}</span>
                        </>
                      ) : (
                        <span className="muted">Deleted user</span>
                      )}
                    </td>
                    <td>{formatDate(o.createdAt, true)}</td>
                    <td>{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                    <td>{formatPrice(o.totalAmount)}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td className="right"><Link to={`/admin/orders/${o._id}`} className="btn btn-outline btn-sm">Manage</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={data.pages} onChange={(p) => set({ page: String(p) })} />
        </div>
      )}
    </>
  );
}
