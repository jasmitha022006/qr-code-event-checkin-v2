import { useState } from 'react';
import api from '../../services/api';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState(''); // 'success' | 'error' | ''
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/contact', form);
      setStatus('success');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message. Please try again.');
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>Contact</h1>
      <div className="card" style={{ maxWidth: 480 }}>
        {status === 'success' ? (
          <p style={{ color: 'var(--success)' }}>Thanks, {form.name}! Your message has been received.</p>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <p className="error-text">{error}</p>}
            <input className="input" placeholder="Your name" required
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="input" type="email" placeholder="Your email" required
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <textarea className="input" placeholder="Message" rows={4} required
              value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            <button className="btn" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
