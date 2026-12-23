import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import { formatDate, getErrorMessage } from '../../utils/format.js';

const EMPTY = { name: '', description: '' };

export default function AdminCategories() {
  const [categories, setCategories] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () =>
    api
      .get('/categories')
      .then(({ data }) => setCategories(data.categories))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setCategories([]);
      });

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, form);
        toast.success('Category updated');
      } else {
        await api.post('/categories', form);
        toast.success('Category created');
      }
      reset();
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const edit = (c) => {
    setEditingId(c._id);
    setForm({ name: c.name, description: c.description || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete category "${c.name}"?`)) return;
    try {
      await api.delete(`/categories/${c._id}`);
      toast.success('Category deleted');
      if (editingId === c._id) reset();
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <h1>Categories</h1>

      <form className="card form-card" onSubmit={onSubmit}>
        <h3>{editingId ? 'Edit category' : 'New category'}</h3>
        <div className="form-grid">
          <label className="field">
            <span>Name *</span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={50} />
          </label>
          <label className="field">
            <span>Description</span>
            <input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={300} />
          </label>
        </div>
        <div className="btn-row">
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create category'}
          </button>
          {editingId && <button type="button" className="btn btn-outline" onClick={reset}>Cancel</button>}
        </div>
      </form>

      {!categories ? (
        <Spinner />
      ) : categories.length === 0 ? (
        <div className="empty"><h3>No categories yet</h3><p className="muted">Create your first one above.</p></div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Description</th><th>Products</th><th>Created</th><th className="right">Actions</th></tr></thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c._id} className={editingId === c._id ? 'row-active' : ''}>
                    <td><strong>{c.name}</strong></td>
                    <td className="muted">{c.description || '—'}</td>
                    <td>{c.productCount}</td>
                    <td>{formatDate(c.createdAt)}</td>
                    <td className="right nowrap">
                      <button className="btn btn-outline btn-sm" onClick={() => edit(c)}>Edit</button>{' '}
                      <button className="btn btn-danger btn-sm" onClick={() => remove(c)} disabled={c.productCount > 0} title={c.productCount > 0 ? 'Remove its products first' : 'Delete'}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
