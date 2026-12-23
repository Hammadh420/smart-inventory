import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/client.js';
import Spinner from '../../components/Spinner.jsx';
import { getErrorMessage } from '../../utils/format.js';

export default function VerifyEmail() {
  const { token } = useParams();
  const [state, setState] = useState({ status: 'loading', message: '' });
  const called = useRef(false); // the token is single-use; avoid a double call in React StrictMode

  useEffect(() => {
    if (called.current) return;
    called.current = true;
    api
      .get(`/auth/verify-email/${token}`)
      .then(({ data }) => setState({ status: 'success', message: data.message }))
      .catch((err) => setState({ status: 'error', message: getErrorMessage(err, 'Verification failed') }));
  }, [token]);

  return (
    <div className="auth-page">
      <div className="card auth-card center">
        {state.status === 'loading' && (
          <>
            <Spinner />
            <p>Verifying your email…</p>
          </>
        )}
        {state.status === 'success' && (
          <>
            <div className="big-icon">✅</div>
            <h2>Email verified</h2>
            <p>{state.message}</p>
            <Link to="/login" className="btn btn-primary">Log in</Link>
          </>
        )}
        {state.status === 'error' && (
          <>
            <div className="big-icon">⚠️</div>
            <h2>Verification failed</h2>
            <p>{state.message}</p>
            <p className="muted small">Log in with your email to request a new verification link.</p>
            <Link to="/login" className="btn btn-outline">Go to login</Link>
          </>
        )}
      </div>
    </div>
  );
}
