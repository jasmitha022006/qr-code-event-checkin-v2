import { useEffect, useState } from 'react';
import EventSelector from '../../components/EventSelector';
import api from '../../services/api';

export default function GoogleForms() {
  const [eventId, setEventId] = useState('');
  const [secret, setSecret] = useState('');
  const [formLink, setFormLink] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copiedField, setCopiedField] = useState('');

  const webhookUrl = `${api.defaults.baseURL}/webhook/google-form`;

  useEffect(() => {
    if (!eventId) return;
    api.get(`/events/${eventId}`).then(({ data }) => setFormLink(data.googleFormLink || ''));
  }, [eventId]);

  const saveFormLink = async () => {
    setSaving(true);
    try {
      await api.put(`/events/${eventId}`, { googleFormLink: formLink });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const script = `function onFormSubmit(e) {
  var values = e.namedValues; // form field name -> array of answers

  var name = values['Name'] ? values['Name'][0] : '';
  var email = values['Email'] ? values['Email'][0] : '';

  var payload = {
    secret: '${secret || 'PASTE_YOUR_FORM_WEBHOOK_SECRET_HERE'}',
    name: name,
    email: email,
    eventId: '${eventId || 'SELECT_AN_EVENT_ABOVE_FIRST'}'
  };

  var options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  var response = UrlFetchApp.fetch('${webhookUrl}', options);
  Logger.log(response.getContentText());
}`;

  const copy = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 2000);
  };

  return (
    <div className="container">
      <h1>Google Forms</h1>
      <p style={{ color: 'var(--text-muted)', maxWidth: 640 }}>
        Connect a Google Form to any event. When a student submits the form, they're
        automatically registered, and their QR code is generated and emailed —
        completely hands-off, no manual entry.
      </p>

      <div className="card" style={{ maxWidth: 640, marginTop: 16 }}>
        <label style={{ fontSize: 13, fontWeight: 600 }}>1. Select the event</label>
        <EventSelector value={eventId} onChange={setEventId} />
      </div>

      {eventId && (
        <>
          <div className="card" style={{ maxWidth: 640, marginTop: 16 }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>2. Google Form link for this event</label>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 6 }}>
              <input
                className="input"
                style={{ marginBottom: 0, flex: 1 }}
                placeholder="https://docs.google.com/forms/d/e/.../viewform"
                value={formLink}
                onChange={(e) => setFormLink(e.target.value)}
              />
              <button className="btn outline" disabled={saving} onClick={saveFormLink}>
                {saving ? 'Saving...' : saved ? 'Saved!' : 'Save'}
              </button>
              {formLink && (
                <a className="btn outline" href={formLink} target="_blank" rel="noreferrer">Open</a>
              )}
            </div>
          </div>

          <div className="card" style={{ maxWidth: 640, marginTop: 16 }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>3. Paste your webhook secret</label>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '4px 0 8px' }}>
              Same value as <code>FORM_WEBHOOK_SECRET</code> in your backend's environment variables.
            </p>
            <input
              className="input"
              placeholder="Same value as FORM_WEBHOOK_SECRET in your .env"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
            />
          </div>

          <div className="card" style={{ marginTop: 16, maxWidth: 700 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: 13, fontWeight: 600 }}>4. Copy this into your Sheet's Apps Script</label>
              <button className="btn outline" onClick={() => copy(script, 'script')}>
                {copiedField === 'script' ? 'Copied!' : 'Copy Script'}
              </button>
            </div>
            <pre style={{
              background: '#0f172a', color: '#e2e8f0', padding: 16, borderRadius: 8,
              overflowX: 'auto', fontSize: 12.5, marginTop: 10,
            }}>
              {script}
            </pre>
          </div>

          <div className="card" style={{ marginTop: 16, fontSize: 14, maxWidth: 700 }}>
            <strong>Where to paste it:</strong> open your Google Form's linked Sheet →
            Extensions → Apps Script → delete any existing code → paste this in → Save →
            click the clock icon (Triggers) → Add Trigger → Function: <code>onFormSubmit</code>,
            Event source: From spreadsheet, Event type: On form submit → Save. Full
            walkthrough in <code>GOOGLE_FORM_SETUP.md</code> in your project files.
          </div>
        </>
      )}
    </div>
  );
}
