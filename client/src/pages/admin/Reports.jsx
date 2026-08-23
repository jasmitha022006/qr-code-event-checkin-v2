import { useEffect, useState } from 'react';
import api, { downloadFile } from '../../services/api';
import EventSelector from '../../components/EventSelector';

export default function Reports() {
  const [eventId, setEventId] = useState('');
  const [summary, setSummary] = useState(null);
  const [exporting, setExporting] = useState(null); // 'csv' | 'excel' | 'pdf' | null
  const [error, setError] = useState('');

  useEffect(() => {
    if (!eventId) return;
    api.get(`/attendance/${eventId}`).then(({ data }) => setSummary(data));
  }, [eventId]);

  const handleExport = async (type, extension) => {
    setError('');
    setExporting(type);
    try {
      await downloadFile(`/export/${type}?eventId=${eventId}`, `attendance.${extension}`);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to export ${type.toUpperCase()}`);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="container">
      <h1>Reports</h1>
      <EventSelector value={eventId} onChange={setEventId} />

      {eventId && summary && (
        <>
          <div className="grid grid-4" style={{ margin: '20px 0' }}>
            <div className="card stat-card"><h2>{summary.totalParticipants}</h2><p>Participants</p></div>
            <div className="card stat-card"><h2>{summary.checkedIn}</h2><p>Checked In</p></div>
            <div className="card stat-card"><h2>{summary.pending}</h2><p>Pending</p></div>
            <div className="card stat-card"><h2>{summary.attendancePercent}%</h2><p>Attendance %</p></div>
          </div>

          <div className="card" style={{ maxWidth: 420 }}>
            <h3>Export Attendance Report</h3>
            {error && <p className="error-text">{error}</p>}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn outline" disabled={exporting === 'csv'} onClick={() => handleExport('csv', 'csv')}>
                {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
              </button>
              <button className="btn outline" disabled={exporting === 'excel'} onClick={() => handleExport('excel', 'xlsx')}>
                {exporting === 'excel' ? 'Exporting...' : 'Export Excel'}
              </button>
              <button className="btn outline" disabled={exporting === 'pdf'} onClick={() => handleExport('pdf', 'pdf')}>
                {exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
