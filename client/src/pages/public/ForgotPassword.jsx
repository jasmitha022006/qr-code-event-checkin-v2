import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [devLink, setDevLink] = useState(''); // only populated when SMTP isn't configured / in dev mode
  const [loading, setLoading] = useState(false);

  const requestReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setDevLink('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgotPassword', { email });
      setMessage(data.message);
      if (data.resetToken) {
        setDevLink(`/reset-password?token=${data.resetToken}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-box card">
      <h2>Forgot Password</h2>
      {error && <p className="error-text">{error}</p>}
      {message && <p style={{ fontSize: 14, color: 'var(--success)' }}>{message}</p>}

      {devLink && (
        <p style={{ fontSize: 13, background: '#fef3c7', padding: 10, borderRadius: 8 }}>
          Dev mode: your SMTP email may not be delivered yet, so here's a direct link —{' '}
          <Link to={devLink}>Reset your password</Link>
        </p>
      )}

      <form onSubmit={requestReset}>
        <input
          className="input"
          type="email"
          placeholder="Your email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button className="btn" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>
      <p style={{ marginTop: 14, fontSize: 14 }}>
        <Link to="/login">Back to login</Link>
      </p>
    </div>
  );
}
