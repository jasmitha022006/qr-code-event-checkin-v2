import { useState } from 'react';
import QRCode from 'react-qr-code';

export default function ShareModal({ isOpen, event, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !event) return null;

  // Prefer googleFormLink if present, otherwise direct event registration url
  const registrationUrl = event.googleFormLink || `${window.location.origin}/events/${event._id}`;
  const eventDateFormatted = new Date(event.date).toLocaleDateString();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(registrationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt('Copy link:', registrationUrl);
    }
  };

  const handleWhatsApp = () => {
    const text = `Register for ${event.title}:\n${registrationUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleEmailInvite = () => {
    const subject = `Invitation to ${event.title}`;
    const body = `Hi,\n\nYou are invited to register for ${event.title} happening on ${eventDateFormatted} at ${event.venue}.\n\nPlease register using this link to get your QR ticket:\n${registrationUrl}\n\nThank you!`;
    window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`, '_blank');
  };

  const handleMoreApps = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: event.title,
          text: `Register for ${event.title}`,
          url: registrationUrl,
        });
      } catch (err) {
        if (err.name !== 'AbortError') handleCopy();
      }
    } else {
      handleCopy();
    }
  };

  const handleDownloadFlyer = () => {
    const svgElement = document.getElementById('qr-flyer-svg');
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    // High resolution canvas for flyer
    const canvasWidth = 600;
    const canvasHeight = 750;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    img.onload = () => {
      // Draw flyer background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Top banner accent
      ctx.fillStyle = '#FF6B4A';
      ctx.fillRect(0, 0, canvasWidth, 12);

      // Event Title
      ctx.fillStyle = '#14213D';
      ctx.font = 'bold 30px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(event.title, canvasWidth / 2, 80);

      // Date & Venue
      ctx.fillStyle = '#6B7280';
      ctx.font = '18px "Inter", sans-serif';
      ctx.fillText(`${eventDateFormatted} · ${event.venue}`, canvasWidth / 2, 115);

      // Scan instruction
      ctx.fillStyle = '#2A4494';
      ctx.font = '600 20px "Space Grotesk", sans-serif';
      ctx.fillText('SCAN WITH YOUR CAMERA TO REGISTER', canvasWidth / 2, 170);

      // Draw QR card background
      const qrBoxSize = 340;
      const qrBoxX = (canvasWidth - qrBoxSize) / 2;
      const qrBoxY = 200;
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#DDE1E8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 16);
      ctx.fill();
      ctx.stroke();

      // Draw QR Code
      const qrSize = 280;
      const qrX = (canvasWidth - qrSize) / 2;
      const qrY = qrBoxY + (qrBoxSize - qrSize) / 2;
      ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

      // Bottom footer text
      ctx.fillStyle = '#6B7280';
      ctx.font = '14px "Inter", sans-serif';
      ctx.fillText('Instant QR Ticket will be emailed upon registration', canvasWidth / 2, 600);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '12px "Inter", sans-serif';
      ctx.fillText('Powered by QR Check-in', canvasWidth / 2, 700);

      // Trigger download
      const pngUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      const safeTitle = event.title.toLowerCase().replace(/[^a-z0-9]/g, '-');
      downloadLink.download = `${safeTitle}-qr-flyer.png`;
      downloadLink.href = pngUrl;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: 20, margin: 0 }}>Share Event Registration</h2>
            <p style={{ color: 'var(--muted)', fontSize: 13, margin: '4px 0 0' }}>
              {event.title} · {eventDateFormatted}
            </p>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* Public Registration Link input */}
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', display: 'block', marginBottom: 6 }}>
            Public Registration Form Share Link
          </label>
          <div className="share-input-group">
            <input
              type="text"
              readOnly
              className="share-input"
              value={registrationUrl}
              onClick={(e) => e.target.select()}
            />
            <button className="btn" style={{ minWidth: 100 }} onClick={handleCopy}>
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--muted)', margin: '6px 0 0', lineHeight: 1.4 }}>
            Anyone with this link can submit their name & email to instantly receive a QR ticket in their inbox.
          </p>
        </div>

        {/* Share buttons row */}
        <div className="share-buttons-grid">
          <button type="button" className="btn-whatsapp" onClick={handleWhatsApp}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.164 8.164 0 01-1.25-4.38c0-4.54 3.7-8.24 8.24-8.24 2.2 0 4.27.86 5.82 2.42a8.177 8.177 0 012.41 5.83c0 4.54-3.7 8.23-8.23 8.23zm4.51-6.17c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.25-1.47-1.39-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.47c-.17 0-.43.06-.66.31-.22.25-.86.84-.86 2.05 0 1.21.88 2.38 1 2.54.12.17 1.74 2.66 4.22 3.73.59.25 1.05.41 1.41.52.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z" />
            </svg>
            WhatsApp
          </button>

          <button type="button" className="btn-share-alt" onClick={handleEmailInvite}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            Email Invite
          </button>

          <button type="button" className="btn-share-alt" onClick={handleMoreApps}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            More Apps
          </button>
        </div>

        <div style={{ marginBottom: 16 }}>
          <a
            href={registrationUrl}
            target="_blank"
            rel="noreferrer"
            className="btn outline"
            style={{ width: '100%', fontSize: 13, display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
            Open Form
          </a>
        </div>

        {/* Scan to Register QR Flyer section */}
        <div className="qr-flyer-box">
          <h4 style={{ margin: '0 0 4px', fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>
            Scan to Register QR Flyer
          </h4>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', lineHeight: 1.4 }}>
            Display or print this QR code at venues or on posters. Participants can scan it with their phone camera to register.
          </p>

          <div className="qr-code-white-card">
            <QRCode id="qr-flyer-svg" value={registrationUrl} size={150} level="M" />
          </div>

          <div>
            <button
              type="button"
              className="btn outline"
              style={{ fontSize: 12, padding: '6px 14px', background: '#fff', border: '1px solid var(--border)' }}
              onClick={handleDownloadFlyer}
            >
              📥 Download QR Flyer (PNG)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
