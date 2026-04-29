// src/components/users/UserCreateModal.jsx

import { useState } from 'react';
import { createUser } from '../../api/usersApi';
import { useToast } from '../../components/ui/ToastProvider';
const initialForm = {
  firstName: '',
  lastName: '',
  email: '',
  temporaryPassword: '',
  role: 'USER',
};

export default function UserCreateModal({ open, onClose, onCreated }) {
  
  const { showToast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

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
      await createUser({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        temporaryPassword: form.temporaryPassword,
        role: form.role,
      });

      setForm(initialForm);
      onCreated?.();
      showToast('Felhasználó létrehozva.', 'success');
      onClose?.();
    } catch (err) {
      showToast('Nem sikerült létrehozni a felhasználót.', 'error');
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Nem sikerült létrehozni a felhasználót.'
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
            <h2>Új felhasználó</h2>
            <p>Hozz létre egy új felhasználót ideiglenes jelszóval.</p>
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
            Ideiglenes jelszó
            <input
              type="text"
              value={form.temporaryPassword}
              onChange={(e) =>
                updateField('temporaryPassword', e.target.value)
              }
              placeholder="pl. Temp1234"
              minLength={6}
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
              {saving ? 'Mentés...' : 'Felhasználó létrehozása'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}