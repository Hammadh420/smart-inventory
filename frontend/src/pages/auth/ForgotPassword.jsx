import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client.js';
import { getErrorMessage } from '../../utils/format.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={onSubmit}>
        <h2>Forgot password</h2>
        <p className="muted">Enter your email and we'll send you a reset link.</p>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Sending…' : 'Send reset link'}
        </button>
        <p className="center small">
          <Link to="/login">Back to login</Link>
        </p>
      </form>
    </div>
  );
}
