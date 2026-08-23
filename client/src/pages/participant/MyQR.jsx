import { useEffect, useState } from 'react';
import api from '../../services/api';
import QRDisplay from '../../components/QRDisplay';

export default function MyQR() {
  const [participants, setParticipants] = useState([]);
  const [selectedId, setSelectedId] = useState('');

  useEffect(() => {
    api.get('/participants/me').then(({ data }) => {
      setParticipants(data);
      if (data.length > 0) setSelectedId(data[0]._id);
    });
  }, []);

  const selected = participants.find((p) => p._id === selectedId);

  return (
    <div className="container">
      <h1>My QR Code</h1>

      {participants.length === 0 ? (
        <p style={{ color: 'var(--muted)' }}>You need to be registered for an event before a QR code can be generated.</p>
      ) : (
        <>
          <select className="input" style={{ maxWidth: 320 }} value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
            {participants.map((p) => (
              <option key={p._id} value={p._id}>{p.eventId?.title}</option>
            ))}
          </select>

          <div className="stub-card" style={{ maxWidth: 320, marginTop: 16 }}>
            <div className="stub-card__head">
              <p style={{ margin: 0, fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Admit One
              </p>
              <h3 style={{ marginTop: 4 }}>{selected?.eventId?.title}</h3>
              <p style={{ fontSize: 13, color: 'var(--muted)', margin: '4px 0 0' }}>
                {selected?.eventId?.date && new Date(selected.eventId.date).toLocaleDateString()} · {selected?.eventId?.venue}
              </p>
            </div>
            <div className="stub-card__perf" />
            <div className="stub-card__body" style={{ textAlign: 'center' }}>
              <QRDisplay qrDataUrl={selected?.qrCode} />
              {!selected?.qrCode && (
                <p style={{ fontSize: 13, color: 'var(--muted)' }}>
                  Your QR hasn't been generated yet — ask the event admin to generate it, then check back.
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
