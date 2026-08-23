import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar" style={{ flexWrap: 'wrap' }}>
      <Link to="/" className="brand">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <rect x="0" y="0" width="8" height="8" rx="1.5" fill="#FF6B4A" />
          <rect x="12" y="0" width="8" height="8" rx="1.5" fill="#FF6B4A" opacity="0.55" />
          <rect x="0" y="12" width="8" height="8" rx="1.5" fill="#FF6B4A" opacity="0.55" />
          <rect x="13" y="13" width="6" height="6" rx="1.5" fill="#FF6B4A" />
        </svg>
        QR Check-in
      </Link>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center' }}>
        {!user && (
          <>
            <Link to="/about">About</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}

        {user?.role === 'admin' && (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/admin/events">Manage Events</Link>
            <Link to="/admin/participants">Participants</Link>
            <Link to="/admin/attendance">Attendance</Link>
            <Link to="/admin/reports">Reports</Link>
            <Link to="/admin/ai-insights">AI Insights</Link>
            <Link to="/admin/settings">Settings</Link>
            <Link to="/profile">Profile</Link>
          </>
        )}

        {user?.role === 'participant' && (
          <>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/my-events">My Events</Link>
            <Link to="/my-qr">My QR</Link>
            <Link to="/my-attendance">Attendance</Link>
            <Link to="/profile">Profile</Link>
          </>
        )}

        {user && (
          <button className="btn outline" style={{ marginLeft: 20 }} onClick={handleLogout}>
            Logout
          </button>
        )}
      </div>
    </nav>
  );
}
