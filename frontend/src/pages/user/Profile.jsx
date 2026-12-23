import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate, getErrorMessage } from '../../utils/format.js';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone || '',
    street: user.address?.street || '',
    city: user.address?.city || '',
    postalCode: user.address?.postalCode || '',
    country: user.address?.country || '',
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { name, phone, ...address } = form;
      const { data } = await api.put('/users/profile', { name, phone, address });
      setUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    if (pw.newPassword !== pw.confirm) return toast.error('New passwords do not match');
    setChanging(true);
    try {
      const { data } = await api.put('/users/change-password', {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      toast.success(data.message);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChanging(false);
    }
  };

  const field = (name, label, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input className="input" name={name} value={form[name]} onChange={onChange} {...props} />
    </label>
  );

  return (
    <div className="container page narrow">
      <h1>My profile</h1>

      <div className="card">
        <h3>Personal information</h3>
        <dl className="info-list">
          <dt>Email</dt><dd>{user.email} {user.isVerified && <span className="badge badge-delivered">Verified</span>}</dd>
          <dt>Role</dt><dd className="capitalize">{user.role}</dd>
          <dt>Member since</dt><dd>{formatDate(user.createdAt)}</dd>
        </dl>
      </div>

      <form className="card" onSubmit={saveProfile}>
        <h3>Edit details</h3>
        <div className="form-grid">
          {field('name', 'Full name', { required: true })}
          {field('phone', 'Phone', { type: 'tel' })}
        </div>
        {field('street', 'Street address')}
        <div className="form-grid three">
          {field('city', 'City')}
          {field('postalCode', 'Postal code')}
          {field('country', 'Country')}
        </div>
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      </form>

      <form className="card" onSubmit={changePassword}>
        <h3>Change password</h3>
        <label className="field">
          <span>Current password</span>
          <input className="input" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required autoComplete="current-password" />
        </label>
        <div className="form-grid">
          <label className="field">
            <span>New password</span>
            <input className="input" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required minLength={6} autoComplete="new-password" />
          </label>
          <label className="field">
            <span>Confirm new password</span>
            <input className="input" type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required autoComplete="new-password" />
          </label>
        </div>
        <button className="btn btn-primary" disabled={changing}>{changing ? 'Updating…' : 'Update password'}</button>
      </form>
    </div>
  );
}
