import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        <span className="brand-badge">S</span>
        <span>SynthoAI</span>
      </Link>
      <div className="nav-links">
        <NavLink to="/" className="nav-link">Home</NavLink>
        <NavLink to="/pricing" className="nav-link">Pricing</NavLink>
        {user ? (
          <>
            <NavLink to="/dashboard" className="nav-link">Dashboard</NavLink>
            <button className="btn btn-secondary btn-small" onClick={logout}>Logout</button>
          </>
        ) : (
          <div className="auth-links">
            <NavLink to="/login" className="auth-link">Login</NavLink>
            <NavLink to="/register" className="btn btn-primary btn-small">Get Started</NavLink>
          </div>
        )}
      </div>
    </nav>
  );
}
