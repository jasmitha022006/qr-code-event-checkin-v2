import { useEffect, useState } from 'react';
import api from '../../services/api';
import EventSelector from '../../components/EventSelector';

export default function Participants() {
  const [eventId, setEventId] = useState('');
  const [participants, setParticipants] = useState([]);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState(null);

  const loadParticipants = () => {
    if (!eventId) return;
    api.get('/participants', { params: { eventId } }).then(({ data }) => setParticipants(data));
  };

  useEffect(() => { loadParticipants(); }, [eventId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/users/search', { params: { q: query } });
        const registeredIds = new Set(participants.map((p) => p.userId?._id));
        setResults(data.filter((u) => !registeredIds.has(u._id)));
      } catch (err) {
        setError(err.response?.data?.message || 'Search failed');
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, participants]);

  const addParticipant = async (userId) => {
    setError('');
    setAdding(userId);
    try {
      await api.post('/participants', { userId, eventId });
      setQuery('');
      setResults([]);
      loadParticipants();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add participant');
    } finally {
      setAdding(null);
    }
  };

  const removeFromEvent = async (id) => {
    if (!confirm('Remove this participant from this event only? Their account and other event registrations stay intact.')) return;
    const { data } = await api.delete(`/participants/${id}`);
    alert(data.message);
    loadParticipants();
  };

  const deleteAccount = async (id) => {
    if (
      !confirm(
        'This permanently deletes this person\'s entire account, their registration for EVERY event, and all their attendance history — not just this event. This cannot be undone. Continue?'
      )
    )
      return;
    const { data } = await api.delete(`/participants/${id}/account`);
    alert(data.message);
    loadParticipants();
  };

  const importCSV = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('eventId', eventId);
    try {
      const { data } = await api.post('/participants/import', formData);
      const detailText = data.details?.length ? `\n\n${data.details.join('\n')}` : '';
      alert(`Imported ${data.added} participants, skipped ${data.skipped}.${detailText}`);
      loadParticipants();
    } catch (err) {
      setError(err.response?.data?.message || 'Import failed');
    }
  };

  return (
    <div className="container">
      <h1>Participants</h1>
      <EventSelector value={eventId} onChange={setEventId} />

      {eventId && (
        <>
          <h3 style={{ marginTop: 24 }}>Add Participant</h3>
          <div className="card" style={{ maxWidth: 480 }}>
            {error && <p className="error-text">{error}</p>}
            <input
              className="input"
              style={{ marginBottom: 0 }}
              placeholder="Search by name or email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {(searching || results.length > 0) && (
              <div style={{ border: '1px solid var(--border)', borderRadius: 8, marginTop: 8 }}>
                {searching && <div style={{ padding: 10, fontSize: 13, color: 'var(--muted)' }}>Searching...</div>}
                {!searching && results.map((u) => (
                  <div key={u._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{u.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{u.email}</div>
                    </div>
                    <button className="btn" style={{ padding: '6px 12px', fontSize: 13 }} disabled={adding === u._id} onClick={() => addParticipant(u._id)}>
                      {adding === u._id ? 'Adding...' : 'Add'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ margin: '16px 0' }}>
            <label className="btn outline" style={{ cursor: 'pointer' }}>
              Import CSV
              <input type="file" accept=".csv" hidden onChange={importCSV} />
            </label>
            <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 10 }}>
              CSV must have an "email" column matching registered users.
            </span>
          </div>

          <table className="card">
            <thead><tr><th>Name</th><th>Email</th><th>QR</th><th>Actions</th></tr></thead>
            <tbody>
              {participants.map((p) => (
                <tr key={p._id}>
                  <td>{p.userId?.name}</td>
                  <td>{p.userId?.email}</td>
                  <td>{p.qrCode ? '✅' : '—'}</td>
                  <td style={{ display: 'flex', gap: 8 }}>
                    <button className="btn outline" onClick={() => removeFromEvent(p._id)}>Remove from Event</button>
                    <button className="btn danger" onClick={() => deleteAccount(p._id)}>Delete Account</button>
                  </td>
                </tr>
              ))}
              {participants.length === 0 && (
                <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No participants yet.</td></tr>
              )}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
