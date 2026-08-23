import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '../../services/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submitReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/resetPassword', { token, newPassword });
      setMessage(`${data.message} Redirecting to login...`);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-box card">
      <h2>Reset Password</h2>
      {error && <p className="error-text">{error}</p>}
      {message && <p style={{ fontSize: 14, color: 'var(--success)' }}>{message}</p>}

      <form onSubmit={submitReset}>
        <input
          className="input"
          placeholder="Reset token"
          required
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <input
          className="input"
          type="password"
          placeholder="New password (min 6 chars)"
          required
          minLength={6}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <button className="btn" style={{ width: '100%' }} disabled={loading}>
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>
      <p style={{ marginTop: 14, fontSize: 14 }}>
        <Link to="/forgot-password">Request a new link</Link>
      </p>
    </div>
  );
}
