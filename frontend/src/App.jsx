import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Generator from './pages/Generator';
import History from './pages/History';
import Pricing from './pages/Pricing';
import SharedView from './pages/SharedView';
import Favorites from './pages/Favorites';
import AccountSettings from './pages/AccountSettings';
import Analytics from './pages/Analytics';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import TeamWorkspace from './pages/TeamWorkspace';
import PromptLibrary from './pages/PromptLibrary';
import Billing from './pages/Billing';
import MediaStudio from './pages/MediaStudio';
import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import Footer from './components/layout/Footer';
import Loader from './components/common/Loader';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader />;
  }

  return user
    ? children
    : <Navigate to="/login" replace state={{ from: location }} />;
}

function AppLayout({ children }) {
  const location = useLocation();
  const { user } = useAuth();
  const isLanding = location.pathname === '/';

  if (isLanding) {
    return (
      <div className="page-shell">
        <Navbar />
        {children}
        <Footer />
      </div>
    );
  }

  return (
    <div className="page-shell">
      <Navbar />
      <div className={user ? 'app-grid' : 'app-grid app-grid-public'}>
        {user && <Sidebar />}
        <main className="main-content">{children}</main>
      </div>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <div className="app-wrapper">
      <Routes>
        <Route path="/" element={<AppLayout><LandingPage /></AppLayout>} />
        <Route path="/login" element={<AppLayout><Login /></AppLayout>} />
        <Route path="/register" element={<AppLayout><Register /></AppLayout>} />
        <Route path="/forgot-password" element={<AppLayout><ForgotPassword /></AppLayout>} />
        <Route path="/reset-password" element={<AppLayout><ResetPassword /></AppLayout>} />
        <Route path="/pricing" element={<AppLayout><Pricing /></AppLayout>} />
        <Route path="/dashboard" element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
        <Route path="/generator" element={<ProtectedRoute><AppLayout><Generator /></AppLayout></ProtectedRoute>} />
        <Route path="/media" element={<ProtectedRoute><AppLayout><MediaStudio /></AppLayout></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><AppLayout><History /></AppLayout></ProtectedRoute>} />
        <Route path="/favorites" element={<ProtectedRoute><AppLayout><Favorites /></AppLayout></ProtectedRoute>} />
        <Route path="/analytics" element={<ProtectedRoute><AppLayout><Analytics /></AppLayout></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><AppLayout><AccountSettings /></AppLayout></ProtectedRoute>} />
        <Route path="/teams" element={<ProtectedRoute><AppLayout><TeamWorkspace /></AppLayout></ProtectedRoute>} />
        <Route path="/team-invite" element={<ProtectedRoute><AppLayout><TeamWorkspace /></AppLayout></ProtectedRoute>} />
        <Route path="/prompts" element={<ProtectedRoute><AppLayout><PromptLibrary /></AppLayout></ProtectedRoute>} />
        <Route path="/billing" element={<ProtectedRoute><AppLayout><Billing /></AppLayout></ProtectedRoute>} />
        <Route path="/shared/:shareId" element={<AppLayout><SharedView /></AppLayout>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
