import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/client.js';
import { getErrorMessage } from '../../utils/format.js';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', {
        name: form.name,
        email: form.email,
        password: form.password,
      });
      setDone(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      const { data } = await api.post('/auth/resend-verification', { email: form.email });
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (done) {
    return (
      <div className="auth-page">
        <div className="card auth-card center">
          <div className="big-icon">✉️</div>
          <h2>Check your inbox</h2>
          <p>{done.message}</p>
          <p className="muted small">
            We sent a verification link to <strong>{form.email}</strong>. Check your spam folder too.
          </p>
          <button className="btn btn-outline" onClick={resend}>Resend verification email</button>
          <p className="small">
            Already verified? <Link to="/login">Log in</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={onSubmit}>
        <h2>Create an account</h2>
        <p className="muted">You'll receive an email to verify your address.</p>

        {error && <div className="alert alert-error">{error}</div>}

        <label className="field">
          <span>Full name</span>
          <input className="input" name="name" value={form.name} onChange={onChange} required autoComplete="name" />
        </label>
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" name="email" value={form.email} onChange={onChange} required autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input className="input" type="password" name="password" value={form.password} onChange={onChange} required minLength={6} autoComplete="new-password" />
        </label>
        <label className="field">
          <span>Confirm password</span>
          <input className="input" type="password" name="confirm" value={form.confirm} onChange={onChange} required autoComplete="new-password" />
        </label>

        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Creating account…' : 'Sign up'}
        </button>
        <p className="center small">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
