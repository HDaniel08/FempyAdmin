import { useMemo, useState } from 'react';
import { changeMyPassword, loginGlobal } from '../api/authApi';
import { AuthContext } from './authStore';

export function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState(() =>
    localStorage.getItem('admin_access_token')
  );

  const [tenantSlug, setTenantSlug] = useState(() =>
    localStorage.getItem('admin_tenant_slug')
  );

  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('admin_user');
    return raw ? JSON.parse(raw) : null;
  });

  const [tenant, setTenant] = useState(() => {
    const raw = localStorage.getItem('admin_tenant');
    return raw ? JSON.parse(raw) : null;
  });

  const [impersonation, setImpersonation] = useState(() => {
    const raw = localStorage.getItem('admin_impersonation');
    return raw ? JSON.parse(raw) : null;
  });

  const isAuthenticated = Boolean(accessToken);
  const isAdmin = user?.role === 'ADMIN';

  async function login({ email, password }) {
    const data = await loginGlobal({ email, password });

    if (data.user?.role !== 'ADMIN') {
      throw new Error('Ehhez a felülethez admin jogosultság szükséges.');
    }

    localStorage.setItem('admin_access_token', data.accessToken);
    localStorage.setItem('admin_tenant_slug', data.tenant.slug);
    localStorage.setItem('admin_user', JSON.stringify(data.user));
    localStorage.setItem('admin_tenant', JSON.stringify(data.tenant));
    localStorage.removeItem('admin_impersonation');

    setAccessToken(data.accessToken);
    setTenantSlug(data.tenant.slug);
    setUser(data.user);
    setTenant(data.tenant);
    setImpersonation(null);

    return data;
  }

  function setImpersonatedSession(data) {
    localStorage.setItem('admin_access_token', data.accessToken);
    localStorage.setItem('admin_tenant_slug', data.tenant.slug);
    localStorage.setItem('admin_user', JSON.stringify(data.user));
    localStorage.setItem('admin_tenant', JSON.stringify(data.tenant));
    localStorage.setItem('admin_impersonation', JSON.stringify(data.impersonation));

    setAccessToken(data.accessToken);
    setTenantSlug(data.tenant.slug);
    setUser(data.user);
    setTenant(data.tenant);
    setImpersonation(data.impersonation);
  }

  async function changePassword(input) {
    const updated = await changeMyPassword(input);
    const nextUser = {
      ...(user ?? {}),
      ...updated,
      mustChangePassword: false,
    };

    localStorage.setItem('admin_user', JSON.stringify(nextUser));
    setUser(nextUser);
    return updated;
  }

  function logout() {
    localStorage.removeItem('admin_access_token');
    localStorage.removeItem('admin_tenant_slug');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('admin_tenant');
    localStorage.removeItem('admin_impersonation');

    setAccessToken(null);
    setTenantSlug(null);
    setUser(null);
    setTenant(null);
    setImpersonation(null);
  }

  const value = useMemo(
    () => ({
      accessToken,
      tenantSlug,
      user,
      tenant,
      impersonation,
      isAuthenticated,
      isAdmin,
      login,
      changePassword,
      setImpersonatedSession,
      logout,
    }),
    [accessToken, tenantSlug, user, tenant, impersonation, isAuthenticated, isAdmin]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {isAuthenticated && user?.mustChangePassword ? (
        <ForcedPasswordModal onSubmit={changePassword} />
      ) : null}
    </AuthContext.Provider>
  );
}

function ForcedPasswordModal({ onSubmit }) {
  const [form, setForm] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (form.newPassword.length < 8) {
      setError('Az új jelszó legalább 8 karakter legyen.');
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError('A két jelszó nem egyezik.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ newPassword: form.newPassword });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Nem sikerült módosítani a jelszót.',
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
            <h2>Állítsd be a jelszavad</h2>
            <p>Az első belépés előtt kérlek, adj meg egy saját jelszót.</p>
          </div>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <label>
            Új jelszó
            <input
              type="password"
              value={form.newPassword}
              onChange={(e) => updateField('newPassword', e.target.value)}
              minLength={8}
              required
              autoFocus
            />
          </label>
          <label>
            Új jelszó még egyszer
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              minLength={8}
              required
            />
          </label>

          {error ? <div className="form-error">{error}</div> : null}

          <div className="modal-actions">
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Mentés...' : 'Jelszó beállítása'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

