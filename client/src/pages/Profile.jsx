import { useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', phone: '' });
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { data } = await api.put('/auth/profile', form);
    localStorage.setItem('user', JSON.stringify({ ...user, name: data.name }));
    setMessage('Profile updated');
  };

  return (
    <div className="container">
      <h1>Profile</h1>
      <div className="card" style={{ maxWidth: 420 }}>
        {message && <p style={{ color: 'var(--success)', fontSize: 14 }}>{message}</p>}
        <form onSubmit={handleSubmit}>
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" />
          <input className="input" value={user?.email} disabled />
          <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" />
          <button className="btn">Save Changes</button>
        </form>
      </div>
    </div>
  );
}
