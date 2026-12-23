import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate, getErrorMessage } from '../../utils/format.js';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = () =>
    api
      .get('/admin/users', { params: { search: query || undefined, status: status || undefined } })
      .then(({ data }) => setUsers(data.users))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setUsers([]);
      });

  useEffect(() => {
    setUsers(null);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, status]);

  const toggle = async (u) => {
    const action = u.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`${action[0].toUpperCase() + action.slice(1)} ${u.name}?`)) return;
    try {
      const { data } = await api.patch(`/admin/users/${u._id}/status`, { isActive: !u.isActive });
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (u) => {
    if (!window.confirm(`Permanently delete ${u.name} (${u.email})? Their past orders are kept.`)) return;
    try {
      await api.delete(`/admin/users/${u._id}`);
      toast.success('User deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <h1>Users</h1>
      <div className="filters">
        <input className="input" type="search" placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All accounts</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
      </div>

      {!users ? (
        <Spinner />
      ) : users.length === 0 ? (
        <div className="empty"><h3>No users found</h3></div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Verified</th><th>Status</th><th>Orders</th><th>Joined</th><th className="right">Actions</th></tr></thead>
              <tbody>
                {users.map((u) => {
                  const protectedRow = u.role === 'admin' || u._id === me._id;
                  return (
                    <tr key={u._id}>
                      <td><Link to={`/admin/users/${u._id}`}>{u.name}</Link></td>
                      <td>{u.email}</td>
                      <td className="capitalize">{u.role}</td>
                      <td>{u.isVerified ? '✓' : <span className="muted">No</span>}</td>
                      <td>
                        <span className={`badge ${u.isActive ? 'badge-delivered' : 'badge-cancelled'}`}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>{u.orderCount}</td>
                      <td>{formatDate(u.createdAt)}</td>
                      <td className="right nowrap">
                        <Link to={`/admin/users/${u._id}`} className="btn btn-outline btn-sm">View</Link>{' '}
                        {!protectedRow && (
                          <>
                            <button className="btn btn-outline btn-sm" onClick={() => toggle(u)}>
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>{' '}
                            <button className="btn btn-danger btn-sm" onClick={() => remove(u)}>Delete</button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
