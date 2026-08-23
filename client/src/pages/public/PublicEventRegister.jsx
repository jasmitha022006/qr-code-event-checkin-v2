import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import QRDisplay from '../../components/QRDisplay';

export default function PublicEventRegister() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/events/${id}`)
      .then(({ data }) => setEvent(data))
      .catch((err) => setError(err.response?.data?.message || 'Event not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/participants/public-register', {
        ...form,
        eventId: id,
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p>Loading event registration...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container" style={{ textAlign: 'center', paddingTop: 60 }}>
        <h2>Event Not Found</h2>
        <p style={{ color: 'var(--muted)' }}>This event does not exist or has been removed.</p>
        <Link to="/" className="btn outline">Back to Home</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 540 }}>
      {/* Event Banner */}
      <div className="stub-card" style={{ marginBottom: 24 }}>
        <div className="stub-card__head">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h1 style={{ fontSize: 24, margin: '0 0 4px' }}>{event.title}</h1>
              <p style={{ color: 'var(--muted)', fontSize: 14, margin: 0 }}>
                📅 {new Date(event.date).toLocaleDateString()} · ⏰ {event.time} · 📍 {event.venue}
              </p>
            </div>
            <span className={`badge ${event.status}`}>{event.status}</span>
          </div>
          {event.description && (
            <p style={{ marginTop: 12, fontSize: 14, color: 'var(--ink-soft)' }}>
              {event.description}
            </p>
          )}
        </div>
        <div className="stub-card__perf" />
        <div className="stub-card__body">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--muted)' }}>
            <span>Event Capacity: <strong>{event.capacity}</strong></span>
            {event.googleFormLink && (
              <a href={event.googleFormLink} target="_blank" rel="noreferrer" style={{ fontWeight: 600, color: 'var(--coral)' }}>
                Fill via Google Form ↗
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Success State with QR Ticket */}
      {result ? (
        <div className="card" style={{ textAlign: 'center', padding: '32px 20px', borderTop: '4px solid var(--success)' }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>🎟️</div>
          <h2>Registration Confirmed!</h2>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 20 }}>
            {result.message}
          </p>

          <div style={{ background: '#fff', padding: 16, borderRadius: 12, display: 'inline-block', border: '1.5px solid var(--border)' }}>
            <QRDisplay qrDataUrl={result.qrCode} fallbackValue={result.participant?.uniqueToken} size={220} />
          </div>

          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 16 }}>
            Show this QR code at the event entrance for fast check-in. A copy has also been sent to <strong>{form.email}</strong>.
          </p>
        </div>
      ) : (
        /* Registration Form */
        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 4 }}>Register for this Event</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 18 }}>
            Enter your details below to receive your QR pass instantly.
          </p>

          {error && <p className="error-text">{error}</p>}

          {event.status === 'closed' ? (
            <div className="qr-alert error">
              Registration for this event is currently closed.
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <label style={{ fontSize: 13, fontWeight: 600 }}>Full Name *</label>
              <input
                className="input"
                placeholder="e.g. John Doe"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />

              <label style={{ fontSize: 13, fontWeight: 600 }}>Email Address *</label>
              <input
                className="input"
                type="email"
                placeholder="e.g. john@example.com"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />

              <label style={{ fontSize: 13, fontWeight: 600 }}>Phone Number (Optional)</label>
              <input
                className="input"
                placeholder="e.g. +1 234 567 8900"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />

              <button
                className="btn"
                style={{ width: '100%', marginTop: 8, padding: '12px' }}
                disabled={submitting}
              >
                {submitting ? 'Registering & Generating Pass...' : 'Register & Get QR Ticket'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
