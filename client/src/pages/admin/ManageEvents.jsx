import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

export default function ManageEvents() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const load = () => api.get('/events').then(({ data }) => setEvents(data));
  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm('Delete this event? This cannot be undone.')) return;
    await api.delete(`/events/${id}`);
    load();
  };

  const handleStatusChange = async (id, status) => {
    setUpdatingId(id);
    try {
      await api.put(`/events/${id}`, { status });
      load();
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = events.filter((ev) => ev.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1>Manage Events</h1>
        <Link to="/admin/events/create" className="btn">+ Create Event</Link>
      </div>

      <input
        className="input"
        style={{ maxWidth: 320 }}
        placeholder="Search events..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <table className="card" style={{ marginTop: 16 }}>
        <thead>
          <tr><th>Title</th><th>Date</th><th>Venue</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {filtered.map((ev) => (
            <tr key={ev._id}>
              <td>{ev.title}</td>
              <td>{new Date(ev.date).toLocaleDateString()}</td>
              <td>{ev.venue}</td>
              <td>
                <select
                  className="input"
                  style={{ marginBottom: 0, padding: '4px 8px', width: 130 }}
                  value={ev.status}
                  disabled={updatingId === ev._id}
                  onChange={(e) => handleStatusChange(ev._id, e.target.value)}
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="closed">Closed</option>
                </select>
              </td>
              <td style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Link className="btn outline" to={`/admin/events/view/${ev._id}`}>View</Link>
                <Link className="btn outline" to={`/admin/events/create?id=${ev._id}`}>Edit</Link>
                <button className="btn danger" onClick={() => handleDelete(ev._id)}>Delete</button>
              </td>
            </tr>
          ))}
          {filtered.length === 0 && (
            <tr><td colSpan={5} style={{ color: 'var(--muted)' }}>No events found.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
