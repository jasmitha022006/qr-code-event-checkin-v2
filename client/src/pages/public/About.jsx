export default function About() {
  return (
    <div className="container">
      <h1>About This Project</h1>
      <div className="card" style={{ maxWidth: 700 }}>
        <p>
          The QR Code Event Check-in Management System replaces manual, paper-based
          attendance with a fast, reliable digital workflow. Admins create events and
          register participants; each participant receives a unique, encrypted QR code
          by email; scanning that code at the door marks attendance instantly and
          prevents duplicate check-ins.
        </p>
        <h3>Why it exists</h3>
        <p>
          Manual attendance in colleges and organizations is slow, error-prone, and
          impossible to analyze in real time. This system solves that with automatic
          tracking, live dashboards, and exportable reports (CSV, Excel, PDF).
        </p>
        <h3>Built with</h3>
        <p>React, Node.js, Express, MongoDB — a full MERN stack application.</p>
      </div>
    </div>
  );
}
