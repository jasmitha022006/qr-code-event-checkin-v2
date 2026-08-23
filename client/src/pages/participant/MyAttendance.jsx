import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function MyAttendance() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/attendance/me').then(({ data }) => setData(data));
  }, []);

  if (!data) return <div className="container">Loading...</div>;

  return (
    <div className="container">
      <h1>My Attendance</h1>

      <h3>Checked In</h3>
      <table className="card">
        <thead><tr><th>Event</th><th>Status</th><th>Check-in Time</th></tr></thead>
        <tbody>
          {data.checkedIn.map((r) => (
            <tr key={r._id}>
              <td>{r.eventId?.title}</td>
              <td><span className={`badge ${r.status}`}>{r.status}</span></td>
              <td>{new Date(r.checkInTime).toLocaleString()}</td>
            </tr>
          ))}
          {data.checkedIn.length === 0 && (
            <tr><td colSpan={3} style={{ color: 'var(--muted)' }}>No check-ins yet.</td></tr>
          )}
        </tbody>
      </table>

      {data.pending.length > 0 && (
        <>
          <h3 style={{ marginTop: 24 }}>Pending (Not Yet Checked In)</h3>
          <table className="card">
            <thead><tr><th>Event</th><th>Status</th></tr></thead>
            <tbody>
              {data.pending.map((r, i) => (
                <tr key={i}>
                  <td>{r.eventId?.title}</td>
                  <td><span className="badge pending">pending</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
