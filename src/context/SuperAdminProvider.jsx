import { useMemo, useState } from 'react';
import { superAdminLogin } from '../api/superAdminApi';
import { SuperAdminContext } from './SuperAdminContext';

export function SuperAdminProvider({ children }) {
  const [accessToken, setAccessToken] = useState(() =>
    localStorage.getItem('super_admin_access_token')
  );
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('super_admin_user');
    return raw ? JSON.parse(raw) : null;
  });

  async function login({ email, password }) {
    const data = await superAdminLogin({ email, password });
    localStorage.setItem('super_admin_access_token', data.accessToken);
    localStorage.setItem('super_admin_user', JSON.stringify(data.user));
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data;
  }

  function logout() {
    localStorage.removeItem('super_admin_access_token');
    localStorage.removeItem('super_admin_user');
    setAccessToken(null);
    setUser(null);
  }

  const value = useMemo(
    () => ({
      accessToken,
      user,
      isAuthenticated: Boolean(accessToken),
      login,
      logout,
    }),
    [accessToken, user]
  );

  return (
    <SuperAdminContext.Provider value={value}>
      {children}
    </SuperAdminContext.Provider>
  );
}
