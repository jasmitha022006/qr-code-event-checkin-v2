import { useState } from 'react';
import api from '../../services/api';
import EventSelector from '../../components/EventSelector';

export default function AIInsights() {
  const [eventId, setEventId] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const generateInsights = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const { data } = await api.get('/ai/insights', { params: { eventId } });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate insights');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>AI Attendance Insights</h1>
      <p style={{ color: 'var(--text-muted)', maxWidth: 600 }}>
        Generates a natural-language summary and recommendations from this event's real
        attendance data using AI.
      </p>

      <EventSelector value={eventId} onChange={setEventId} />

      <button className="btn" style={{ marginTop: 16 }} disabled={!eventId || loading} onClick={generateInsights}>
        {loading ? 'Analyzing...' : 'Generate AI Insights'}
      </button>

      {error && <p className="error-text" style={{ marginTop: 16 }}>{error}</p>}

      {result && (
        <div className="grid grid-2" style={{ marginTop: 24 }}>
          <div className="card">
            <h3>
              AI Summary{' '}
              {result.aiGenerated === false && (
                <span className="badge pending" style={{ marginLeft: 8, fontSize: 11 }}>offline fallback</span>
              )}
            </h3>
            <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{result.insight}</p>
          </div>
          <div className="card">
            <h3>Raw Data Used</h3>
            <table>
              <tbody>
                <tr><td>Registered</td><td>{result.data.totalRegistered}</td></tr>
                <tr><td>Checked In</td><td>{result.data.checkedIn}</td></tr>
                <tr><td>No-shows</td><td>{result.data.noShows}</td></tr>
                <tr><td>Late Arrivals</td><td>{result.data.lateArrivals}</td></tr>
                <tr><td>Attendance Rate</td><td>{result.data.attendanceRate}%</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
