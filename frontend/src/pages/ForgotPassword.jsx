import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { requestPasswordReset } from '../services/authService';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await requestPasswordReset(email.trim().toLowerCase());
      setMessage(response.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to send a password reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-card card">
      <h2>Reset your password</h2>
      <p className="muted">Enter the email for your SynthoAI account.</p>
      <form onSubmit={submit}>
        <Input label="Email" id="reset-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="settings-success" role="status">{message}</p>}
        <Button type="submit" disabled={loading}>{loading ? 'Sending...' : 'Send reset link'}</Button>
      </form>
      <p className="muted"><Link to="/login">Back to login</Link></p>
    </section>
  );
}
