import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await register({
        username: form.username.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      if (response.success) {
        const destination = location.state?.from;
        navigate(destination
          ? { pathname: destination.pathname, search: destination.search, hash: destination.hash }
          : '/dashboard', { replace: true });
      } else {
        setError(response.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to create your account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card card">
      <h2>Create your account</h2>
      <p className="muted">Join SynthoAI and start generating premium content today.</p>
      <form onSubmit={handleSubmit}>
        <Input label="Username" id="username" autoComplete="username" minLength={2} maxLength={40} required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <Input label="Email" id="email" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Password" id="password" type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <Input label="Confirm password" id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
        {error ? <p className="auth-error" role="alert">{error}</p> : null}
        <Button type="submit" className="btn-primary" disabled={loading}>{loading ? 'Creating account...' : 'Register'}</Button>
      </form>
      <p className="muted" style={{ marginTop: 12 }}>
        Already have an account? <Link to="/login" state={location.state}>Login</Link>
      </p>
    </div>
  );
}
