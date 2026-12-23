import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateProfile } from '../services/authService';
import Button from '../components/common/Button';
import Input from '../components/common/Input';

export default function AccountSettings() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    username: user?.username || '',
    avatar: user?.avatar || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    usageAlertThreshold: String(user?.usageAlertThreshold || 80),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    if (form.newPassword && !form.currentPassword) {
      setError('Enter your current password to set a new password.');
      return;
    }

    setLoading(true);
    try {
      const response = await updateProfile({
        username: form.username,
        avatar: form.avatar.trim(),
        usageAlertThreshold: Number(form.usageAlertThreshold),
        ...(form.newPassword ? {
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        } : {}),
      });
      updateUser(response.data);
      setForm((current) => ({ ...current, currentPassword: '', newPassword: '', confirmPassword: '' }));
      setMessage('Your account settings have been saved.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save your account settings.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="settings-page">
      <header className="favorites-header">
        <div>
          <span className="favorites-eyebrow">YOUR ACCOUNT</span>
          <h2 className="section-title">Account settings</h2>
          <p className="muted">Update your profile and keep your account secure.</p>
        </div>
      </header>

      <form className="card settings-form" onSubmit={handleSubmit}>
        <h3>Profile</h3>
        <Input label="Username" id="settings-username" autoComplete="username" minLength={2} maxLength={40} required value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
        <Input label="Avatar URL (optional)" id="settings-avatar" type="url" value={form.avatar} onChange={(event) => setForm({ ...form, avatar: event.target.value })} />
        <Input label="Email address" id="settings-email" type="email" value={user?.email || ''} disabled />
        <div className="input-group">
          <label htmlFor="usage-alert-threshold">Usage alert at</label>
          <select
            id="usage-alert-threshold"
            value={form.usageAlertThreshold}
            onChange={(event) => setForm({ ...form, usageAlertThreshold: event.target.value })}
          >
            {[50, 75, 80, 90, 100].map((threshold) => (
              <option value={threshold} key={threshold}>{threshold}% of token limit</option>
            ))}
          </select>
        </div>

        <div className="settings-divider" />
        <h3>Change password</h3>
        <p className="muted">Leave these fields blank if you do not want to change your password.</p>
        <Input label="Current password" id="current-password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={(event) => setForm({ ...form, currentPassword: event.target.value })} />
        <Input label="New password" id="new-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} />
        <Input label="Confirm new password" id="confirm-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} />

        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="settings-success" role="status">{message}</p>}
        <Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save changes'}</Button>
      </form>
    </section>
  );
}
