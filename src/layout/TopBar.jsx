// src/layout/Topbar.jsx

import { useAuth } from '../context/authStore';
import { endTenantImpersonation } from '../api/superAdminApi';

export default function Topbar() {
  const { user, tenant, impersonation, logout } = useAuth();

  async function returnToSuperAdmin() {
    if (tenant?.id) {
      try {
        await endTenantImpersonation(tenant.id, {
          reason: impersonation?.reason,
        });
      } catch {
        // The local session still needs to be cleared if the audit close call fails.
      }
    }
    logout();
    window.location.href = '/super-admin/inspector';
  }

  return (
    <header className="topbar">
      <div>
        <h2>{tenant?.name || 'Admin felulet'}</h2>
        <p>
          {user?.firstName} {user?.lastName} · {user?.role}
        </p>
        {impersonation?.active ? (
          <p className="impersonation-banner">
            Superadmin nezet · ok: {impersonation.reason}
          </p>
        ) : null}
      </div>

      {impersonation?.active ? (
        <button className="ghost-button" onClick={returnToSuperAdmin}>
          Vissza superadminba
        </button>
      ) : (
        <button className="ghost-button" onClick={logout}>
          Kijelentkezes
        </button>
      )}
    </header>
  );
}
