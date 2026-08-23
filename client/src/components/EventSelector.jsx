import { useEffect, useState } from 'react';
import api from '../services/api';

// A dropdown that lets an admin pick which event's data a page should operate on.
// Calls onChange(eventId) whenever the selection changes, and auto-selects the
// first event once the list loads.
export default function EventSelector({ value, onChange }) {
  const [events, setEvents] = useState([]);

  useEffect(() => {
    api.get('/events').then(({ data }) => {
      setEvents(data);
      if (!value && data.length > 0) onChange(data[0]._id);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <select className="input" style={{ maxWidth: 320 }} value={value || ''} onChange={(e) => onChange(e.target.value)}>
      <option value="" disabled>Select an event...</option>
      {events.map((ev) => (
        <option key={ev._id} value={ev._id}>
          {ev.title} — {new Date(ev.date).toLocaleDateString()}
        </option>
      ))}
    </select>
  );
}
