import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { getErrorMessage } from '../../utils/format.js';

const EMPTY = { name: '', description: '', price: '', quantity: '', category: '' };

export default function AdminProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/categories').then(({ data }) => setCategories(data.categories)).catch(() => {});
    if (!isEdit) return;
    api
      .get(`/products/${id}`)
      .then(({ data: { product } }) => {
        setForm({
          name: product.name,
          description: product.description,
          price: product.price,
          quantity: product.quantity,
          category: product.category?._id || '',
        });
        setPreview(product.image?.url || '');
      })
      .catch((err) => setError(getErrorMessage(err, 'Product not found')))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  useEffect(() => () => preview.startsWith('blob:') && URL.revokeObjectURL(preview), [preview]);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be 2 MB or smaller');
      e.target.value = '';
      return;
    }
    setImageFile(file);
    setRemoveImage(false);
    setPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.category) return setError('Please choose a category (create one first if the list is empty).');

    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => body.append(k, v));
    if (imageFile) body.append('image', imageFile);
    if (removeImage) body.append('removeImage', 'true');

    setSaving(true);
    try {
      if (isEdit) await api.put(`/products/${id}`, body);
      else await api.post('/products', body);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save product'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <>
      <Link to="/admin/products" className="muted">← Back to products</Link>
      <h1>{isEdit ? 'Edit product' : 'Add product'}</h1>

      <form className="card form-card" onSubmit={onSubmit}>
        {error && <div className="alert alert-error">{error}</div>}

        <label className="field">
          <span>Name *</span>
          <input className="input" name="name" value={form.name} onChange={onChange} required maxLength={120} />
        </label>
        <label className="field">
          <span>Description *</span>
          <textarea className="input" name="description" rows={4} value={form.description} onChange={onChange} required maxLength={2000} />
        </label>
        <div className="form-grid three">
          <label className="field">
            <span>Price *</span>
            <input className="input" type="number" name="price" min="0" step="0.01" value={form.price} onChange={onChange} required />
          </label>
          <label className="field">
            <span>Quantity in stock *</span>
            <input className="input" type="number" name="quantity" min="0" step="1" value={form.quantity} onChange={onChange} required />
          </label>
          <label className="field">
            <span>Category *</span>
            <select className="input" name="category" value={form.category} onChange={onChange} required>
              <option value="">Select…</option>
              {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </label>
        </div>
        {categories.length === 0 && (
          <p className="small text-warning">No categories yet — <Link to="/admin/categories">create one first</Link>.</p>
        )}

        <div className="field">
          <span>Image (JPG, PNG, WEBP · max 2 MB)</span>
          <div className="image-upload">
            {preview && !removeImage ? (
              <ProductImage src={preview} alt="Preview" className="thumb-lg" />
            ) : (
              <div className="img-placeholder thumb-lg">No image</div>
            )}
            <div>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={onFile} />
              {isEdit && preview && !imageFile && !removeImage && (
                <button type="button" className="link-btn" onClick={() => setRemoveImage(true)}>Remove current image</button>
              )}
            </div>
          </div>
        </div>

        <div className="btn-row">
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create product'}
          </button>
          <Link to="/admin/products" className="btn btn-outline">Cancel</Link>
        </div>
      </form>
    </>
  );
}
