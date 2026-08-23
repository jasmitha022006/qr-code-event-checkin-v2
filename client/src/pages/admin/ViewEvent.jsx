import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';

export default function ViewEvent() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    Promise.all([api.get(`/events/${id}`), api.get(`/attendance/${id}`)]).then(
      ([{ data: ev }, { data: s }]) => {
        setEvent(ev);
        setSummary(s);
      }
    );
  }, [id]);

  const [copied, setCopied] = useState(false);

  const handleCopyLink = async (link) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt('Copy link:', link);
    }
  };

  if (!event) return <div className="container">Loading...</div>;

  return (
    <div className="container">
      <h1>{event.title}</h1>
      <p style={{ color: 'var(--text-muted)' }}>
        {new Date(event.date).toLocaleDateString()} · {event.time} · {event.venue} · Capacity: {event.capacity}
      </p>
      <p>{event.description}</p>
      <span className="badge pending">{event.status}</span>

      {event.googleFormLink && (
        <div className="card" style={{ margin: '20px 0', background: 'var(--paper)', borderLeft: '4px solid var(--coral)' }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.04em', marginBottom: 4 }}>
            Google Form Registration Link
          </div>
          <p style={{ fontSize: 13, color: 'var(--cobalt)', wordBreak: 'break-all', margin: '4px 0 10px' }}>
            {event.googleFormLink}
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" style={{ fontSize: 13, padding: '6px 14px' }} onClick={() => handleCopyLink(event.googleFormLink)}>
              {copied ? '✅ Copied Share Link!' : '📋 Copy / Share Form Link'}
            </button>
            <a href={event.googleFormLink} target="_blank" rel="noreferrer" className="btn outline" style={{ fontSize: 13, padding: '6px 12px' }}>
              🔗 Open Google Form
            </a>
          </div>
        </div>
      )}

      {summary && (
        <div className="grid grid-4" style={{ margin: '20px 0' }}>
          <div className="card stat-card"><h2>{summary.totalParticipants}</h2><p>Participants</p></div>
          <div className="card stat-card"><h2>{summary.checkedIn}</h2><p>Checked In</p></div>
          <div className="card stat-card"><h2>{summary.pending}</h2><p>Pending</p></div>
          <div className="card stat-card"><h2>{summary.attendancePercent}%</h2><p>Attendance</p></div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <Link className="btn outline" to="/admin/participants">Manage Participants</Link>
        <Link className="btn outline" to="/admin/attendance">View Attendance</Link>
        <Link className="btn outline" to="/admin/reports">Reports</Link>
        <Link className="btn outline" to={`/admin/events/create?id=${id}`}>Edit Event</Link>
      </div>
    </div>
  );
}
