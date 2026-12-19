import { useState } from 'react';
import api from '../../../api';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';

export default function Settings() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    if (fields.get('newPassword') !== fields.get('confirmation')) {
      setMessage('The new passwords do not match.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await api.put('/staff/change-password', {
        currentPassword: fields.get('currentPassword'), newPassword: fields.get('newPassword')
      });
      form.reset();
      setMessage('Password updated.');
    } catch (error) {
      setMessage(error.response?.data?.message || 'Could not update your password.');
    } finally {
      setBusy(false);
    }
  }
  return <section className="space-y-6">
    <h1 className="text-2xl font-bold">Clinic Settings</h1>
    <form onSubmit={save} className="max-w-md space-y-4 rounded-xl border bg-white p-6">
      <h2 className="font-semibold">Change your password</h2>
      <label className="block">Current password<Input name="currentPassword" type="password" autoComplete="current-password" required /></label>
      <label className="block">New password<Input name="newPassword" type="password" autoComplete="new-password" required /></label>
      <label className="block">Confirm new password<Input name="confirmation" type="password" autoComplete="new-password" required /></label>
      <Button type="submit" disabled={busy}>Save password</Button>
      <p role="status">{message}</p>
    </form>
  </section>;
}
