import { useMemo, useState } from 'react';
import { loginGlobal } from '../api/authApi';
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
      setImpersonatedSession,
      logout,
    }),
    [accessToken, tenantSlug, user, tenant, impersonation, isAuthenticated, isAdmin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

