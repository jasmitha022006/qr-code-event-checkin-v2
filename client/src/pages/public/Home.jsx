import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Home() {
  const { user } = useAuth();
  return (
    <div className="container" style={{ textAlign: 'center', paddingTop: 60 }}>
      <h1>QR Code Event Check-in</h1>
      <p style={{ color: 'var(--muted)', maxWidth: 500, margin: '0 auto 24px' }}>
        Create events, register participants, and check them in instantly with QR codes —
        no more paper sign-in sheets.
      </p>
      <Link className="btn" to={user ? '/dashboard' : '/register'}>
        {user ? 'Go to Dashboard' : 'Get Started'}
      </Link>
    </div>
  );
}
