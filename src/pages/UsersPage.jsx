// src/pages/UsersPage.jsx

import { useEffect, useMemo, useState } from 'react';
import {
  activateUser,
  deactivateUser,
  getUsers,
} from '../api/usersApi';

import UserCreateModal from '../components/users/UserCreateModal';
import UserEditModal from '../components/users/UserEditModal';

import ConfirmModal from '../components/ui/ConfirmModal';
import { useToast } from '../components/ui/ToastProvider';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [actionLoading, setActionLoading] = useState(false);

  //MODALCREATE
  const [createOpen, setCreateOpen] = useState(false);
  //MODALMODIFY
  const [editOpen, setEditOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  //TOAST
  const { showToast } = useToast();
  //MODALCONFIRM
  const [confirmState, setConfirmState] = useState({
    open: false,
    user: null,
  });

  function openEditModal(user) {
    setSelectedUser(user);
    setEditOpen(true);
  }

  async function loadUsers() {
    setError('');

    try {
      const data = await getUsers();
      setUsers(data);
    } catch (err) {
      console.error(err);
      setError('Nem sikerült betölteni a felhasználókat.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();

    if (!q) return users;

    return users.filter((user) => {
      const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();

      return (
        fullName.includes(q) ||
        user.email?.toLowerCase().includes(q) ||
        user.role?.toLowerCase().includes(q) ||
        user.position?.name?.toLowerCase().includes(q)
      );
    });
  }, [users, search]);

  function requestToggleUser(user) {
    setConfirmState({
      open: true,
      user,
    });
  }
  async function confirmToggleUser() {
    const user = confirmState.user;
    if (!user) return;
    setActionLoading(true);
    try {
      if (user.isDeleted) {
        await activateUser(user.id);
        showToast('Felhasználó aktiválva.', 'success');
      } else {
        await deactivateUser(user.id);
        showToast('Felhasználó deaktiválva.', 'success');
      }

      await loadUsers();
    } catch (err) {
      console.error(err);
      showToast('Nem sikerült módosítani a felhasználó státuszát.', 'error');
    } finally {
      setActionLoading(false);
      setConfirmState({
        open: false,
        user: null,
      });
    }
  }

  if (loading) {
    return <div className="page-state">Felhasználók betöltése...</div>;
  }

  return (
    <section className="page-stack">
      <div className="page-header">
        <div>
          <h1>Felhasználók</h1>
          <p>Adminisztrátorok, vezetők és munkatársak kezelése.</p>
        </div>

        <button className="primary-button" onClick={() => setCreateOpen(true)}>
          Új felhasználó
        </button>
      </div>

      <div className="toolbar-card">
        <input
          type="search"
          placeholder="Keresés név, email, szerepkör vagy pozíció alapján..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <span>{filteredUsers.length} találat</span>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Név</th>
              <th>Email</th>
              <th>Szerepkör</th>
              <th>Pozíció</th>
              <th>Státusz</th>
              <th>Művelet</th>
            </tr>
          </thead>

          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <strong>
                    {user.lastName} {user.firstName}
                  </strong>
                  {user.profile?.nickname && (
                    <small>{user.profile.nickname}</small>
                  )}
                </td>

                <td>{user.email}</td>

                <td>
                  <span className="role-pill">{user.role}</span>
                </td>

                <td>{user.position?.name || 'Nincs megadva'}</td>

                <td>
                  <span
                    className={
                      user.isDeleted
                        ? 'status-pill inactive'
                        : 'status-pill active'
                    }
                  >
                    {user.isDeleted ? 'Inaktív' : 'Aktív'}
                  </span>
                </td>

                <td>
                  <div className="table-actions">
                    <button
                      className="table-action-button"
                      onClick={() => openEditModal(user)}
                      disabled={actionLoading}
                    >
                      Szerkesztés
                    </button>

                    <button
                      className="table-action-button"
                      onClick={() => requestToggleUser(user)}
                      disabled={actionLoading}
                    >
                      {user.isDeleted ? 'Aktiválás' : 'Deaktiválás'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan="6" className="empty-table">
                  Nincs megjeleníthető felhasználó.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <UserCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={loadUsers}
      />
      <UserEditModal
        open={editOpen}
        user={selectedUser}
        onClose={() => {
          setEditOpen(false);
          setSelectedUser(null);
        }}
        onUpdated={loadUsers}
      />
      <ConfirmModal
        open={confirmState.open}
        title={
          confirmState.user?.isDeleted
            ? 'Felhasználó aktiválása'
            : 'Felhasználó deaktiválása'
        }
        message={
          confirmState.user
            ? `${confirmState.user.lastName} ${confirmState.user.firstName} státuszát módosítod.`
            : ''
        }
        confirmLabel={
          actionLoading
            ? 'Feldolgozás...'
            : confirmState.user?.isDeleted
              ? 'Aktiválás'
              : 'Deaktiválás'
        }
        danger={!confirmState.user?.isDeleted}
        loading={actionLoading}
        onCancel={() =>
          setConfirmState({
            open: false,
            user: null,
          })
        }
        onConfirm={confirmToggleUser}
      />
    </section>
  );
}