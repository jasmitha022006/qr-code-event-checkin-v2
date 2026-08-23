import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Navbar from './components/Navbar';

// Public pages
import Home from './pages/public/Home';
import About from './pages/public/About';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import Contact from './pages/public/Contact';
import ForgotPassword from './pages/public/ForgotPassword';
import ResetPassword from './pages/public/ResetPassword';
import PublicEventRegister from './pages/public/PublicEventRegister';

// Shared pages
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';

// Admin pages
import ManageEvents from './pages/admin/ManageEvents';
import CreateEvent from './pages/admin/CreateEvent';
import ViewEvent from './pages/admin/ViewEvent';
import AdminParticipants from './pages/admin/Participants';
import AdminAttendance from './pages/admin/Attendance';
import AdminReports from './pages/admin/Reports';
import Settings from './pages/admin/Settings';
import AIInsights from './pages/admin/AIInsights';

// Participant pages
import MyEvents from './pages/participant/MyEvents';
import MyQR from './pages/participant/MyQR';
import MyAttendance from './pages/participant/MyAttendance';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Navbar />
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/events/:id" element={<PublicEventRegister />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Shared (any logged-in user) */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin/events" element={<ProtectedRoute role="admin"><ManageEvents /></ProtectedRoute>} />
          <Route path="/admin/events/create" element={<ProtectedRoute role="admin"><CreateEvent /></ProtectedRoute>} />
          <Route path="/admin/events/view/:id" element={<ProtectedRoute role="admin"><ViewEvent /></ProtectedRoute>} />
          <Route path="/admin/participants" element={<ProtectedRoute role="admin"><AdminParticipants /></ProtectedRoute>} />
          <Route path="/admin/attendance" element={<ProtectedRoute role="admin"><AdminAttendance /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute role="admin"><AdminReports /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute role="admin"><Settings /></ProtectedRoute>} />
          <Route path="/admin/ai-insights" element={<ProtectedRoute role="admin"><AIInsights /></ProtectedRoute>} />

          {/* Participant */}
          <Route path="/my-events" element={<ProtectedRoute role="participant"><MyEvents /></ProtectedRoute>} />
          <Route path="/my-qr" element={<ProtectedRoute role="participant"><MyQR /></ProtectedRoute>} />
          <Route path="/my-attendance" element={<ProtectedRoute role="participant"><MyAttendance /></ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
