// Displays a QR code image returned by the backend (base64 data URL).
// Falls back to client-side rendering only if no server QR is available yet.
import QRCode from 'react-qr-code';

export default function QRDisplay({ qrDataUrl, fallbackValue, size = 220 }) {
  if (qrDataUrl) {
    return (
      <img
        src={qrDataUrl}
        alt="QR Code"
        width={size}
        height={size}
        style={{ borderRadius: 8, border: '1px solid var(--border)' }}
      />
    );
  }

  if (fallbackValue) {
    return (
      <div style={{ background: 'white', padding: 12, display: 'inline-block', borderRadius: 8 }}>
        <QRCode value={fallbackValue} size={size - 24} />
      </div>
    );
  }

  return <p style={{ color: 'var(--muted)' }}>QR code not generated yet</p>;
}
