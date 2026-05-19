// src/pages/OrganizationPage.jsx

import { useEffect, useMemo, useState } from 'react';
import {
  createPosition,
  deletePosition,
  getPositions,
  updatePosition,
} from '../api/positionsApi';

import { getUsers, assignUserPosition } from '../api/usersApi';
import { useToast } from '../components/ui/toastContext';
import ConfirmModal from '../components/ui/ConfirmModal';

const emptyForm = {
  name: '',
  parentId: '',
};

export default function OrganizationPage() {
  const [positions, setPositions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  //TOAST
  const { showToast } = useToast();
const [actionLoading, setActionLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState({
  open: false,
  position: null,
});
  //USERS STATE
  const [users, setUsers] = useState([]);
const [selectedPositionId, setSelectedPositionId] = useState('');

  async function loadPositions() {
    setError('');

    try {
      const data = await getPositions();
      setPositions(data);
    } catch (err) {
      console.error(err);
      setError('Nem sikerült betölteni a pozíciókat.');
    }
  }

  async function loadUsers() {
  try {
    const data = await getUsers();
    setUsers(data);
  } catch (err) {
    console.error(err);
    setError('Nem sikerült betölteni a felhasználókat.');
  }
}

useEffect(() => {
  async function loadAll() {
    setLoading(true);
    await Promise.all([loadPositions(), loadUsers()]);
    setLoading(false);
  }

  loadAll();
}, []);

  const tree = useMemo(() => buildTree(positions), [positions]);

  const selectedPosition = positions.find((p) => p.id === selectedPositionId);

const usersInSelectedPosition = users.filter(
  (user) => user.position?.id === selectedPositionId
);

const usersWithoutSelectedPosition = users.filter(
  (user) => !user.isDeleted && user.position?.id !== selectedPositionId
);

  function updateField(key, value) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  function startEdit(position) {
    setEditingId(position.id);
    setForm({
      name: position.name,
      parentId: position.parentId ?? '',
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setActionLoading(true);

    const payload = {
      name: form.name.trim(),
      parentId: form.parentId || null,
    };

    try {
      if (editingId) {
        await updatePosition(editingId, payload);
      showToast('Pozíció módosítva.', 'success');
      } else {
        await createPosition(payload);
        showToast('Pozíció létrehozva.', 'success');
      }

      cancelEdit();
      await loadPositions();
    
    } catch (err) {
      console.error(err);
      showToast('Nem sikerült menteni a pozíciót.', 'error');
   
    }finally{
      setActionLoading(false);
    }
  }

  async function handleAssignUser(userId) {
  if (!selectedPositionId) return;

  try {
    await assignUserPosition(userId, selectedPositionId);
    await Promise.all([loadPositions(), loadUsers()]);
    showToast('Felhasználó hozzárendelve.', 'success');
  } catch (err) {
    console.error(err);
    showToast('Nem sikerült hozzárendelni a felhasználót.', 'error');
   
  }
}

async function handleRemoveUserFromPosition(userId) {
  try {
    await assignUserPosition(userId, null);
    await Promise.all([loadPositions(), loadUsers()]);
    showToast('Felhasználó eltávolítva a pozícióból.', 'success');
  } catch (err) {
    console.error(err);
    showToast('Nem sikerült eltávolítani a felhasználót a pozícióból.','error');
  }
}

function requestDelete(position) {
  setConfirmDelete({
    open: true,
    position,
  });
}

async function confirmDeletePosition() {
  const position = confirmDelete.position;
  if (!position) return;
   setActionLoading(true);

  try {
    await deletePosition(position.id);

    showToast('Pozíció törölve.', 'success');

    await loadPositions();
  } catch (err) {
    console.error(err);

    showToast(
        'Nem sikerült törölni. Lehet, hogy van hozzárendelt felhasználó.',
      'error'
    );
  } finally {
        setActionLoading(false);
    setConfirmDelete({
      open: false,
      position: null,
    });
  }
}

  if (loading) {
    return (
      <section className="page-stack">
        <div className="skeleton-line wide" />
        <div className="organization-layout">
          <div className="skeleton-card tall" />
          <div className="skeleton-card tall" />
        </div>
      </section>
    );
  }

  return (
    <section className="page-stack">
      <div className="page-header">
        <div>
          <h1>Szervezeti felépítés</h1>
          <p>Pozíciók létrehozása, módosítása és hierarchikus megjelenítése.</p>
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}

      <div className="organization-layout">
        <section className="org-panel">
          <h2>{editingId ? 'Pozíció szerkesztése' : 'Új pozíció'}</h2>

          <form className="modal-form" onSubmit={handleSubmit}>
            <label>
              Pozíció neve
              <input
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                required
              />
            </label>

            <label>
              Felettes pozíció
              <select
                value={form.parentId}
                onChange={(e) => updateField('parentId', e.target.value)}
              >
                <option value="">Nincs felettes / gyökér pozíció</option>

                {positions
                  .filter((p) => p.id !== editingId)
                  .map((position) => (
                    <option key={position.id} value={position.id}>
                      {position.name}
                    </option>
                  ))}
              </select>
            </label>

            <div className="modal-actions">
              {editingId && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={cancelEdit}
                >
                  Mégse
                </button>
              )}

             <button type="submit" className="primary-button" disabled={actionLoading}>
  {actionLoading
    ? 'Mentés...'
    : editingId
      ? 'Módosítás mentése'
      : 'Pozíció létrehozása'}
</button>
            </div>
          </form>
        </section>

        <section className="org-panel">
          <h2>Pozíciók</h2>

          <div className="position-list">
            {positions.map((position) => (
              <div className="position-row" key={position.id}>
                <div>
                  <strong>{position.name}</strong>
                  <span>
                    Felettes: {position.parent?.name || 'Nincs'} · Felhasználók:{' '}
                    {position._count?.users ?? 0}
                  </span>
                </div>

                <div className="table-actions">
                  <button
                    className="table-action-button"
                    onClick={() => startEdit(position)}
                  >
                    Szerkesztés
                  </button>

                  <button
                    className="table-action-button danger"
                 onClick={() => requestDelete(position)}
                  >
                    Törlés
                  </button>
                </div>
              </div>
            ))}

            {positions.length === 0 && (
              <div className="empty-table">Még nincs pozíció. Hozd létre az első szervezeti egységet a bal oldali űrlappal.</div>
            )}
          </div>
        </section>
      </div>

      <section className="org-panel">
  <h2>Felhasználók pozícióba rendelése</h2>

  <div className="assignment-grid">
    <label className="assignment-select">
      Pozíció kiválasztása
      <select
        value={selectedPositionId}
        onChange={(e) => setSelectedPositionId(e.target.value)}
      >
        <option value="">Válassz pozíciót...</option>

        {positions.map((position) => (
          <option key={position.id} value={position.id}>
            {position.name}
          </option>
        ))}
      </select>
    </label>

    {selectedPositionId && (
      <>
        <div className="assignment-column">
          <h3>
            Ebben a pozícióban
            {selectedPosition ? `: ${selectedPosition.name}` : ''}
          </h3>

          <div className="assignment-list">
            {usersInSelectedPosition.map((user) => (
              <div className="assignment-user" key={user.id}>
                <div>
                  <strong>
                    {user.lastName} {user.firstName}
                  </strong>
                  <span>{user.email}</span>
                </div>

                <button
                  className="table-action-button danger"
                  onClick={() => handleRemoveUserFromPosition(user.id)}
                >
                  Eltávolítás
                </button>
              </div>
            ))}

            {usersInSelectedPosition.length === 0 && (
              <div className="empty-table">
                Még nincs felhasználó ebben a pozícióban.
              </div>
            )}
          </div>
        </div>

        <div className="assignment-column">
          <h3>Hozzárendelhető felhasználók</h3>

          <div className="assignment-list">
            {usersWithoutSelectedPosition.map((user) => (
              <div className="assignment-user" key={user.id}>
                <div>
                  <strong>
                    {user.lastName} {user.firstName}
                  </strong>
                  <span>
                    {user.position?.name
                      ? `Jelenlegi pozíció: ${user.position.name}`
                      : 'Nincs pozícióban'}
                  </span>
                </div>

                <button
                  className="table-action-button"
                  onClick={() => handleAssignUser(user.id)}
                >
                  Hozzárendelés
                </button>
              </div>
            ))}

            {usersWithoutSelectedPosition.length === 0 && (
              <div className="empty-table">
                Nincs hozzárendelhető felhasználó.
              </div>
            )}
          </div>
        </div>
      </>
    )}
  </div>
</section>

      <section className="org-tree-card">
        <div className="section-title">
          <h2>Grafikus hierarchia</h2>
          <p>Egyszerű tree nézet a céges struktúrához.</p>
        </div>

        {tree.length > 0 ? (
          <div className="org-tree">
            {tree.map((node) => (
              <TreeNode key={node.id} node={node} />
            ))}
          </div>
        ) : (
          <div className="empty-table">Nincs megjeleníthető hierarchia.</div>
        )}
      </section>
      <ConfirmModal
  open={confirmDelete.open}
  title="Pozíció törlése"
  message={
    confirmDelete.position
      ? `${confirmDelete.position.name} pozíció törlésre kerül. Az alárendelt pozíciók feljebb kerülnek.`
      : ''
  }
   confirmLabel={actionLoading ? 'Törlés...' : 'Törlés'}
  danger
  loading={actionLoading}
  onCancel={() =>
    setConfirmDelete({
      open: false,
      position: null,
    })
  }
  onConfirm={confirmDeletePosition}
/>
    </section>
  );
}

function TreeNode({ node }) {
  const [open, setOpen] = useState(true);
  const hasChildren = node.children?.length > 0;
  return (
    <div className="tree-node-wrap">
      <div className="tree-node">
        <button
          className="tree-toggle"
          type="button"
          onClick={() => hasChildren && setOpen((prev) => !prev)}
          disabled={!hasChildren}
        >
          {hasChildren ? (open ? '-' : '+') : ''}
        </button>
        <strong>{node.name}</strong>
        <span>{node._count?.users ?? 0} felhasználó</span>
      </div>

      {hasChildren && open && (
        <div className="tree-children">
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} />
          ))}
        </div>
      )}
    </div>
  );
}

function buildTree(items) {
  const map = new Map();

  items.forEach((item) => {
    map.set(item.id, {
      ...item,
      children: [],
    });
  });

  const roots = [];

  map.forEach((item) => {
    if (item.parentId && map.has(item.parentId)) {
      map.get(item.parentId).children.push(item);
    } else {
      roots.push(item);
    }
  });

  return roots;
}
