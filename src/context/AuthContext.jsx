// src/context/AuthContext.jsx

import { createContext, useContext, useMemo, useState } from 'react';
import { loginGlobal } from '../api/authApi';

const AuthContext = createContext(null);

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

    setAccessToken(data.accessToken);
    setTenantSlug(data.tenant.slug);
    setUser(data.user);
    setTenant(data.tenant);

    return data;
  }

  function logout() {
    localStorage.removeItem('admin_access_token');
    localStorage.removeItem('admin_tenant_slug');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('admin_tenant');

    setAccessToken(null);
    setTenantSlug(null);
    setUser(null);
    setTenant(null);
  }

  const value = useMemo(
    () => ({
      accessToken,
      tenantSlug,
      user,
      tenant,
      isAuthenticated,
      isAdmin,
      login,
      logout,
    }),
    [accessToken, tenantSlug, user, tenant, isAuthenticated, isAdmin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}