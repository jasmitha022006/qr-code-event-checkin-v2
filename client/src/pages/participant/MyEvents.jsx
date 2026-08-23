import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

export default function MyEvents() {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/participants/me').then(({ data }) => setParticipants(data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="container">Loading...</div>;

  return (
    <div className="container">
      <h1>My Events</h1>
      {participants.length === 0 ? (
        <p style={{ color: 'var(--muted)' }}>You're not registered for any events yet. Check with an admin to be added.</p>
      ) : (
        <div className="grid grid-2">
          {participants.map((p) => (
            <div className="card" key={p._id}>
              <strong>{p.eventId?.title}</strong>
              <p style={{ fontSize: 13, color: 'var(--muted)' }}>
                {p.eventId?.date && new Date(p.eventId.date).toLocaleDateString()} · {p.eventId?.time} · {p.eventId?.venue}
              </p>
              <span className={`badge ${p.eventId?.status}`}>{p.eventId?.status}</span>
              <div style={{ marginTop: 10 }}>
                <Link className="btn outline" to="/my-qr">View My QR</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
