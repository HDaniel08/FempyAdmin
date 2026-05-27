// src/pages/UsersPage.jsx

import { useEffect, useMemo, useState } from 'react';
import {
  activateUser,
  assignUserPosition,
  deactivateUser,
  getUserSupport,
  getUsers,
  updateUser,
} from '../api/usersApi';
import { getPositions } from '../api/positionsApi';

import UserCreateModal from '../components/users/UserCreateModal';
import UserEditModal from '../components/users/UserEditModal';

import ConfirmModal from '../components/ui/ConfirmModal';
import { useToast } from '../components/ui/toastContext';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [positions, setPositions] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [actionLoading, setActionLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkRole, setBulkRole] = useState('');
  const [bulkPositionId, setBulkPositionId] = useState('');
  const [supportUser, setSupportUser] = useState(null);
  const [supportData, setSupportData] = useState(null);
  const [supportLoading, setSupportLoading] = useState(false);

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

  async function loadPositions() {
    try {
      setPositions(await getPositions());
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    loadUsers();
    loadPositions();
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

  function toggleSelected(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleAllVisible() {
    const visibleIds = filteredUsers.map((user) => user.id);
    const allVisibleSelected = visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds((prev) =>
      allVisibleSelected
        ? prev.filter((id) => !visibleIds.includes(id))
        : [...new Set([...prev, ...visibleIds])],
    );
  }

  async function handleBulkAction(type) {
    if (!selectedIds.length) return;
    setActionLoading(true);
    try {
      if (type === 'activate') {
        await Promise.all(selectedIds.map((id) => activateUser(id)));
      }
      if (type === 'deactivate') {
        await Promise.all(selectedIds.map((id) => deactivateUser(id)));
      }
      if (type === 'role' && bulkRole) {
        await Promise.all(selectedIds.map((id) => updateUser(id, { role: bulkRole })));
      }
      if (type === 'position') {
        await Promise.all(selectedIds.map((id) => assignUserPosition(id, bulkPositionId || null)));
      }
      showToast('Tömeges művelet lefutott.', 'success');
      setSelectedIds([]);
      await loadUsers();
    } catch (err) {
      console.error(err);
      showToast('A tömeges művelet nem sikerült minden felhasználóra.', 'error');
    } finally {
      setActionLoading(false);
    }
  }

  async function openSupportDrawer(user) {
    setSupportUser(user);
    setSupportData(null);
    setSupportLoading(true);
    try {
      setSupportData(await getUserSupport(user.id));
    } catch (err) {
      console.error(err);
      showToast('Nem sikerült betölteni a support adatokat.', 'error');
    } finally {
      setSupportLoading(false);
    }
  }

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
    return <TableSkeleton title="Felhasználók" />;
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

      <div className="toolbar-card">
        <label className="inline-check">
          <input
            type="checkbox"
            checked={filteredUsers.length > 0 && filteredUsers.every((user) => selectedIds.includes(user.id))}
            onChange={toggleAllVisible}
          />
          {selectedIds.length} kijelölve
        </label>
        <select value={bulkRole} onChange={(e) => setBulkRole(e.target.value)}>
          <option value="">Szerepkör módosítása</option>
          <option value="USER">USER</option>
          <option value="LEADER">LEADER</option>
          <option value="ADMIN">ADMIN</option>
        </select>
        <button className="secondary-button" disabled={!selectedIds.length || !bulkRole || actionLoading} onClick={() => handleBulkAction('role')}>Szerepkör mentése</button>
        <select value={bulkPositionId} onChange={(e) => setBulkPositionId(e.target.value)}>
          <option value="">Nincs pozíció / törlés</option>
          {positions.map((position) => (
            <option key={position.id} value={position.id}>{position.name}</option>
          ))}
        </select>
        <button className="secondary-button" disabled={!selectedIds.length || actionLoading} onClick={() => handleBulkAction('position')}>Pozíció mentése</button>
        <button className="secondary-button" disabled={!selectedIds.length || actionLoading} onClick={() => handleBulkAction('activate')}>Aktiválás</button>
        <button className="secondary-button" disabled={!selectedIds.length || actionLoading} onClick={() => handleBulkAction('deactivate')}>Deaktiválás</button>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th></th>
              <th>Név</th>
              <th>Email</th>
              <th>Szerepkör</th>
              <th>Pozíció</th>
              <th>Státusz</th>
              <th>Jelszó</th>
              <th>Művelet</th>
            </tr>
          </thead>

          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(user.id)}
                    onChange={() => toggleSelected(user.id)}
                  />
                </td>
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
                  {user.mustChangePassword ? (
                    <span className="status-pill warning">Csere szükséges</span>
                  ) : (
                    <span className="status-pill active">Rendben</span>
                  )}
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
                    <button
                      className="table-action-button"
                      onClick={() => openSupportDrawer(user)}
                      disabled={actionLoading}
                    >
                      Support
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan="8" className="empty-table">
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
        key={selectedUser?.id ?? 'new-selection'}
        open={editOpen}
        user={selectedUser}
        onClose={() => {
          setEditOpen(false);
          setSelectedUser(null);
        }}
        onUpdated={loadUsers}
      />
      {supportUser ? (
        <UserSupportDrawer
          user={supportUser}
          data={supportData}
          loading={supportLoading}
          onClose={() => {
            setSupportUser(null);
            setSupportData(null);
          }}
        />
      ) : null}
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

function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('hu-HU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function formatDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return hours ? `${hours} o ${minutes} p` : `${minutes} p`;
}

function UserSupportDrawer({ user, data, loading, onClose }) {
  const detail = data?.user ?? user;
  const [tab, setTab] = useState('overview');

  return (
    <div className="drawer-backdrop">
      <aside className="support-drawer">
        <div className="modal-header">
          <div>
            <h2>{detail.lastName} {detail.firstName}</h2>
            <p>{detail.email} · {detail.role}</p>
          </div>
          <button className="icon-button" onClick={onClose}>x</button>
        </div>

        {loading ? <div className="page-state">Support adatok betöltése...</div> : null}

        {!loading && data ? (
          <div className="drawer-content">
            <div className="inspector-tabs">
              {[
                ['overview', 'Áttekintés'],
                ['activity', 'Aktivitás'],
                ['devices', 'Eszközök'],
                ['questions', 'Kérdőívek'],
              ].map(([id, label]) => (
                <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </div>

            {tab === 'overview' ? <section>
              <h3>Alapadatok</h3>
              <p>Pozíció: {detail.position?.name ?? 'Nincs megadva'}</p>
              <p>Státusz: {detail.isDeleted ? 'Inaktív' : 'Aktív'}</p>
              <p>Utolsó app aktivitás: {formatDate(data.usage?.lastSeenAt)}</p>
              <p>Összes app idő: {formatDuration(data.usage?.totalSeconds ?? 0)}</p>
            </section> : null}

            {tab === 'devices' ? <section>
              <h3>Eszközök</h3>
              {(data.devices ?? []).map((device) => (
                <div className="inspector-list-row compact" key={device.id}>
                  <strong>{device.deviceInfo?.modelName ?? device.deviceInfo?.platform ?? 'Eszköz'}</strong>
                  <span>{formatDate(device.lastSeenAt ?? device.createdAt)}</span>
                </div>
              ))}
              {!data.devices?.length ? <p>Nincs regisztralt eszkoz.</p> : null}
            </section> : null}

            {tab === 'overview' ? <section>
              <h3>Hangulati előzmények</h3>
              {(data.recentMoods ?? []).map((mood) => (
                <div className="inspector-list-row compact" key={mood.id}>
                  <strong>{formatDate(mood.date)}</strong>
                  <span>Mood: {mood.mood}</span>
                </div>
              ))}
            </section> : null}

            {tab === 'questions' ? <section>
              <h3>Napi kérdés</h3>
              <p>Függő válaszok: {data.dailyQuestions?.pendingAnswers ?? 0}</p>
              {(data.dailyQuestions?.recentAnswers ?? []).slice(0, 5).map((answer) => (
                <div className="inspector-list-row" key={answer.id}>
                  <strong>{answer.question?.question ?? 'Kérdés'}</strong>
                  <span>{answer.filledAt ? 'Kitöltve' : 'Függőben'} · {formatDate(answer.createdAt)}</span>
                </div>
              ))}
            </section> : null}

            {tab === 'activity' ? <section>
              <h3>Aktivitási idővonal</h3>
              {(data.activity ?? []).map((item) => (
                <div className="inspector-list-row" key={item.id}>
                  <strong>{item.event}</strong>
                  <span>{formatDate(item.createdAt)} · {item.category}</span>
                </div>
              ))}
            </section> : null}
          </div>
        ) : null}
      </aside>
    </div>
  );
}

function TableSkeleton({ title }) {
  return (
    <section className="page-stack">
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p>Adatok betöltése...</p>
        </div>
      </div>
      <div className="skeleton-line wide" />
      <div className="skeleton-card tall" />
    </section>
  );
}

