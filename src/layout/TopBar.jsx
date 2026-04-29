// src/layout/Topbar.jsx

import { useAuth } from '../context/AuthContext';

export default function Topbar() {
  const { user, tenant, logout } = useAuth();

  return (
    <header className="topbar">
      <div>
        <h2>{tenant?.name || 'Admin felület'}</h2>
        <p>
          {user?.firstName} {user?.lastName} · {user?.role}
        </p>
      </div>

      <button className="ghost-button" onClick={logout}>
        Kijelentkezés
      </button>
    </header>
  );
}