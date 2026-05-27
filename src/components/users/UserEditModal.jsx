import { useEffect, useState } from 'react';
import { setUserPassword, updateUser } from '../../api/usersApi';
import { useToast } from '../../components/ui/toastContext';

function userToForm(user) {
  return {
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    email: user?.email ?? '',
    role: user?.role ?? 'USER',
    newPassword: '',
    confirmPassword: '',
    mustChangePassword: true,
  };
}

export default function UserEditModal({ open, user, onClose, onUpdated }) {
  const [form, setForm] = useState(() => userToForm(user));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { showToast } = useToast();

  useEffect(() => {
    if (open && user) {
      setForm(userToForm(user));
      setError('');
    }
  }, [open, user]);

  if (!open || !user) return null;

  function updateField(key, value) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      await updateUser(user.id, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        role: form.role,
      });

      if (form.newPassword) {
        if (form.newPassword.length < 8) {
          throw new Error('Az új jelszó legalább 8 karakter legyen.');
        }
        if (form.newPassword !== form.confirmPassword) {
          throw new Error('A két jelszó nem egyezik.');
        }
        await setUserPassword(user.id, {
          newPassword: form.newPassword,
          mustChangePassword: form.mustChangePassword,
        });
      }

      onUpdated?.();
      showToast('Felhasználó módosítva.', 'success');
      onClose?.();
    } catch (err) {
      showToast('Nem sikerült módosítani.', 'error');
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Nem sikerült módosítani a felhasználót.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <section className="modal-card">
        <div className="modal-header">
          <div>
            <h2>Felhasználó szerkesztése</h2>
            <p>{user.email}</p>
          </div>

          <button className="icon-button" onClick={onClose} type="button">
            ×
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-grid two">
            <label>
              Vezetéknév
              <input
                value={form.lastName}
                onChange={(e) => updateField('lastName', e.target.value)}
                required
              />
            </label>

            <label>
              Keresztnév
              <input
                value={form.firstName}
                onChange={(e) => updateField('firstName', e.target.value)}
                required
              />
            </label>
          </div>

          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              required
            />
          </label>

          <label>
            Szerepkör
            <select
              value={form.role}
              onChange={(e) => updateField('role', e.target.value)}
            >
              <option value="USER">USER</option>
              <option value="LEADER">LEADER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </label>

          <div className="form-divider" />

          <div className="form-grid two">
            <label>
              Új jelszó
              <input
                type="password"
                value={form.newPassword}
                onChange={(e) => updateField('newPassword', e.target.value)}
                minLength={8}
                placeholder="Csak akkor töltsd ki, ha módosítod"
              />
            </label>

            <label>
              Új jelszó még egyszer
              <input
                type="password"
                value={form.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                minLength={8}
              />
            </label>
          </div>

          <label className="inline-check">
            <input
              type="checkbox"
              checked={form.mustChangePassword}
              onChange={(e) =>
                updateField('mustChangePassword', e.target.checked)
              }
            />
            Kötelező jelszócsere a következő belépéskor
          </label>

          {error && <div className="form-error">{error}</div>}

          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={saving}
            >
              Mégse
            </button>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Mentés...' : 'Módosítás mentése'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
