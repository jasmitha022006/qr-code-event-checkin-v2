import { useEffect, useState } from 'react';
import api from '../../services/api';
import EventSelector from '../../components/EventSelector';
import QRScanner from '../../components/QRScanner';

export default function Attendance() {
  const [eventId, setEventId] = useState('');
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [mode, setMode] = useState('table'); // 'table' | 'scan'
  const [scanResult, setScanResult] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const load = async () => {
    if (!eventId) return;
    const [{ data: att }, { data: sum }] = await Promise.all([
      api.get('/attendance', { params: { eventId, status: statusFilter || undefined } }),
      api.get(`/attendance/${eventId}`),
    ]);
    setRecords(att);
    setSummary(sum);
  };

  useEffect(() => { load(); }, [eventId, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleScan = async (decodedText) => {
    try {
      const { data } = await api.post('/scanQR', { data: decodedText, device: navigator.userAgent });
      setScanResult({ success: true, message: data.message });
      load();
    } catch (err) {
      setScanResult({ success: false, message: err.response?.data?.message || 'Scan failed' });
    }
  };

  const filtered = records.filter((r) =>
    (r.participantId?.userId?.name || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container">
      <h1>Attendance</h1>
      <EventSelector value={eventId} onChange={setEventId} />

      {eventId && summary && (
        <div className="grid grid-4" style={{ margin: '20px 0' }}>
          <div className="card stat-card"><h2>{summary.totalParticipants}</h2><p>Participants</p></div>
          <div className="card stat-card"><h2>{summary.checkedIn}</h2><p>Checked In</p></div>
          <div className="card stat-card"><h2>{summary.pending}</h2><p>Pending</p></div>
          <div className="card stat-card"><h2>{summary.attendancePercent}%</h2><p>Attendance</p></div>
        </div>
      )}

      {eventId && (
        <>
          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            <button className={`btn ${mode === 'table' ? '' : 'outline'}`} onClick={() => setMode('table')}>Live Table</button>
            <button className={`btn ${mode === 'scan' ? '' : 'outline'}`} onClick={() => { setMode('scan'); setScanResult(null); }}>Scan QR</button>
          </div>

          {mode === 'scan' ? (
            <div className="card" style={{ maxWidth: 420 }}>
              <QRScanner onScan={handleScan} />
              {scanResult && (
                <p style={{ marginTop: 12, fontWeight: 600, color: scanResult.success ? 'var(--success)' : 'var(--danger)' }}>
                  {scanResult.success ? '✅ ' : '❌ '} {scanResult.message}
                </p>
              )}
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                <input className="input" style={{ maxWidth: 240, marginBottom: 0 }} placeholder="Search name..."
                  value={search} onChange={(e) => setSearch(e.target.value)} />
                <select className="input" style={{ maxWidth: 160, marginBottom: 0 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="">All statuses</option>
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                </select>
              </div>
              <table className="card">
                <thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Check-in Time</th></tr></thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r._id}>
                      <td>{r.participantId?.userId?.name || '(participant removed)'}</td>
                      <td>{r.participantId?.userId?.email || '—'}</td>
                      <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                      <td>{new Date(r.checkInTime).toLocaleString()}</td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No attendance records yet.</td></tr>
                  )}
                </tbody>
              </table>
            </>
          )}
        </>
      )}
    </div>
  );
}
