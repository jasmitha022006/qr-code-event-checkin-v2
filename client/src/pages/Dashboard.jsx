import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ShareModal from '../components/ShareModal';

export default function Dashboard() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedEventId, setCopiedEventId] = useState(null);
  const [shareModalEvent, setShareModalEvent] = useState(null);

  useEffect(() => {
    api.get('/events').then(({ data }) => setEvents(data)).finally(() => setLoading(false));
  }, []);

  const today = new Date().toDateString();
  const todayEvents = events.filter((e) => new Date(e.date).toDateString() === today);

  const handleCopyLink = async (eventId, link) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedEventId(eventId);
      setTimeout(() => setCopiedEventId(null), 2000);
    } catch {
      prompt('Copy link:', link);
    }
  };

  return (
    <div className="container">
      <h1>Welcome, {user?.name}</h1>

      {/* 4 Stat Cards */}
      <div className="grid grid-4" style={{ margin: '20px 0' }}>
        <div className="card stat-card">
          <h2>{events.length}</h2>
          <p>TOTAL EVENTS</p>
        </div>
        <div className="card stat-card">
          <h2>{todayEvents.length}</h2>
          <p>TODAY'S EVENTS</p>
        </div>
        <div className="card stat-card">
          <h2>{events.filter((e) => e.status === 'upcoming').length}</h2>
          <p>UPCOMING</p>
        </div>
        <div className="card stat-card">
          <h2>{events.filter((e) => e.status === 'closed').length}</h2>
          <p>CLOSED</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 28 }}>
        {user?.role === 'admin' ? (
          <>
            <Link to="/admin/events/create" className="btn">+ Create Event</Link>
            <Link to="/admin/events" className="btn outline">Manage Events</Link>
            <Link to="/admin/participants" className="btn outline">Participants</Link>
            <Link to="/admin/attendance" className="btn outline">Attendance</Link>
          </>
        ) : (
          <>
            <Link to="/my-events" className="btn">My Events</Link>
            <Link to="/my-qr" className="btn outline">My QR</Link>
            <Link to="/my-attendance" className="btn outline">My Attendance</Link>
          </>
        )}
      </div>

      {/* Recent Events Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: 16 }}>Recent Events</h3>
        {user?.role === 'admin' && (
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>
            💡 Click <strong>Share Form</strong> on any event to copy or share its public registration link.
          </span>
        )}
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="grid grid-2">
          {events.map((ev) => {
            const registrationUrl = ev.googleFormLink || `${window.location.origin}/events/${ev._id}`;

            return (
              <div className="stub-card" key={ev._id}>
                {/* Stub Card Header */}
                <div className="stub-card__head">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <strong style={{ fontSize: 16, color: 'var(--ink)' }}>{ev.title}</strong>
                      <p style={{ color: 'var(--muted)', fontSize: 13, margin: '6px 0 0', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span>📅 {new Date(ev.date).toLocaleDateString()}</span>
                        <span>📍 {ev.venue}</span>
                        <span>👥 Cap: {ev.capacity}</span>
                      </p>
                    </div>
                    <span className={`badge ${ev.status}`}>{ev.status}</span>
                  </div>
                </div>

                {/* Perforated ticket edge line with punched notches */}
                <div className="stub-card__perf" />

                {/* Stub Card Body */}
                <div className="stub-card__body">
                  {user?.role === 'admin' ? (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <Link
                        to={`/admin/events/view/${ev._id}`}
                        className="btn outline"
                        style={{ fontSize: 13, padding: '7px 14px' }}
                      >
                        View Details
                      </Link>

                      <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
                        <button
                          type="button"
                          className="btn outline"
                          style={{ fontSize: 13, padding: '7px 14px' }}
                          onClick={() => handleCopyLink(ev._id, registrationUrl)}
                        >
                          {copiedEventId === ev._id ? 'Copied!' : 'Copy Link'}
                        </button>
                        <button
                          type="button"
                          className="btn"
                          style={{ fontSize: 13, padding: '7px 14px', background: '#FF6B4A' }}
                          onClick={() => setShareModalEvent(ev)}
                        >
                          Share Form
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, color: 'var(--muted)' }}>Capacity: {ev.capacity}</span>
                      <Link to="/my-events" className="btn outline" style={{ fontSize: 13, padding: '6px 14px' }}>
                        View Details
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {events.length === 0 && (
            <p style={{ color: 'var(--muted)' }}>No events scheduled.</p>
          )}
        </div>
      )}

      {/* Share Modal (Photo 2) */}
      <ShareModal
        isOpen={Boolean(shareModalEvent)}
        event={shareModalEvent}
        onClose={() => setShareModalEvent(null)}
      />
    </div>
  );
}
