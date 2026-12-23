import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from;
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await login({ ...form, email: form.email.trim().toLowerCase() });
      if (response.success) {
        navigate(
          returnTo
            ? { pathname: returnTo.pathname, search: returnTo.search, hash: returnTo.hash }
            : '/dashboard',
          { replace: true }
        );
      } else {
        setError(response.message || 'Login failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card card">
      <h2>Welcome back</h2>
      <p className="muted">Log in to continue your AI content workflow.</p>
      {location.state?.notice && <p className="settings-success" role="status">{location.state.notice}</p>}
      {returnTo ? (
        <p className="login-redirect-notice" role="status">
          Sign in to open your requested workspace page.
        </p>
      ) : null}
      <form onSubmit={handleSubmit}>
        <Input label="Email" id="email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Password" id="password" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error ? <p className="auth-error" role="alert">{error}</p> : null}
        <Button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Signing in...' : 'Login'}</Button>
      </form>
      <p className="muted" style={{ marginTop: 12 }}>
        Don’t have an account? <Link to="/register">Create one</Link>
      </p>
      <p className="muted"><Link to="/forgot-password">Forgot your password?</Link></p>
    </div>
  );
}
