import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../services/api';

const emptyForm = { title: '', description: '', date: '', time: '', venue: '', capacity: 50, googleFormLink: '' };

export default function CreateEvent() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('id');
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!editId) return;
    api.get(`/events/${editId}`).then(({ data }) => {
      setForm({
        title: data.title,
        description: data.description || '',
        date: data.date?.slice(0, 10),
        time: data.time,
        venue: data.venue,
        capacity: data.capacity,
        googleFormLink: data.googleFormLink || '',
      });
    });
  }, [editId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (editId) {
        await api.put(`/events/${editId}`, form);
      } else {
        await api.post('/events', form);
      }
      navigate('/admin/events');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>{editId ? 'Edit Event' : 'Create Event'}</h1>
      <form className="card" style={{ maxWidth: 480 }} onSubmit={handleSubmit}>
        {error && <p className="error-text">{error}</p>}
        <input className="input" placeholder="Event title" required
          value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <textarea className="input" placeholder="Description" rows={3}
          value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <div className="grid grid-2">
          <input className="input" type="date" required
            value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <input className="input" type="time" required
            value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
        </div>
        <input className="input" placeholder="Venue" required
          value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} />
        <input className="input" type="number" placeholder="Capacity" min={1} required
          value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} />
        <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>
          Google Form Link (Optional)
        </label>
        <input className="input" placeholder="https://docs.google.com/forms/d/e/.../viewform"
          value={form.googleFormLink} onChange={(e) => setForm({ ...form, googleFormLink: e.target.value })} />
        <button className="btn" disabled={loading}>
          {loading ? 'Saving...' : editId ? 'Update Event' : 'Create Event'}
        </button>
      </form>
    </div>
  );
}
