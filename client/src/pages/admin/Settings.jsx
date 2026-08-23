import { useState } from 'react';
import api from '../../services/api';

export default function Settings() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const { data } = await api.put('/auth/changePassword', form);
      setMessage(data.message);
      setForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password');
    }
  };

  return (
    <div className="container">
      <h1>Settings</h1>
      <div className="card" style={{ maxWidth: 420 }}>
        <h3>Change Password</h3>
        {message && <p style={{ color: 'var(--success)', fontSize: 14 }}>{message}</p>}
        {error && <p className="error-text">{error}</p>}
        <form onSubmit={handleSubmit}>
          <input className="input" type="password" placeholder="Current password" required
            value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
          <input className="input" type="password" placeholder="New password (min 6 chars)" required minLength={6}
            value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
          <button className="btn">Update Password</button>
        </form>
      </div>
    </div>
  );
}
