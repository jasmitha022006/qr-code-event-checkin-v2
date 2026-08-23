import { useEffect, useState } from 'react';
import api from '../../services/api';
import EventSelector from '../../components/EventSelector';
import QRDisplay from '../../components/QRDisplay';

export default function QRGenerator() {
  const [eventId, setEventId] = useState('');
  const [participants, setParticipants] = useState([]);
  const [generating, setGenerating] = useState(null);
  const [preview, setPreview] = useState(null); // participant currently shown in preview panel
  const [notice, setNotice] = useState(null); // { success, message }

  const load = () => {
    if (!eventId) return;
    api.get('/participants', { params: { eventId } }).then(({ data }) => setParticipants(data));
  };

  useEffect(() => { load(); }, [eventId]); // eslint-disable-line react-hooks/exhaustive-deps

  const generateQR = async (participant) => {
    setGenerating(participant._id);
    setNotice(null);
    try {
      const { data } = await api.post('/generateQR', { participantId: participant._id });
      setPreview({ ...participant, qrCode: data.qrCode });
      setNotice(
        data.emailSent
          ? { success: true, message: `QR emailed to ${participant.userId?.email}` }
          : { success: false, message: data.emailError || 'QR generated but email failed.' }
      );
      load();
    } catch (err) {
      setNotice({ success: false, message: err.response?.data?.message || 'Failed to generate QR' });
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="container">
      <h1>QR Generator</h1>
      <EventSelector value={eventId} onChange={setEventId} />

      {notice && (
        <p style={{ marginTop: 12, fontWeight: 600, color: notice.success ? 'var(--success)' : 'var(--danger)' }}>
          {notice.success ? '✅ ' : '⚠️ '} {notice.message}
        </p>
      )}

      {eventId && (
        <div className="grid grid-2" style={{ marginTop: 20 }}>
          <table className="card">
            <thead><tr><th>Name</th><th>Email</th><th>QR Status</th><th>Action</th></tr></thead>
            <tbody>
              {participants.map((p) => (
                <tr key={p._id}>
                  <td>{p.userId?.name}</td>
                  <td>{p.userId?.email}</td>
                  <td>{p.qrCode ? (p.emailSent ? '✅ Emailed' : '✅ Generated') : '—'}</td>
                  <td>
                    <button className="btn outline" disabled={generating === p._id} onClick={() => generateQR(p)}>
                      {generating === p._id ? 'Generating...' : p.qrCode ? 'Regenerate & Resend' : 'Generate & Email'}
                    </button>
                  </td>
                </tr>
              ))}
              {participants.length === 0 && (
                <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>No participants for this event yet.</td></tr>
              )}
            </tbody>
          </table>

          {preview ? (
            <div className="stub-card">
              <div className="stub-card__head">
                <p style={{ margin: 0, fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Preview
                </p>
                <h3 style={{ marginTop: 4 }}>{preview.userId?.name}</h3>
              </div>
              <div className="stub-card__perf" />
              <div className="stub-card__body" style={{ textAlign: 'center' }}>
                <QRDisplay qrDataUrl={preview.qrCode} />
              </div>
            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center' }}>
              <h3>Preview</h3>
              <p style={{ color: 'var(--muted)', fontSize: 14 }}>Generate a QR to preview it here.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
