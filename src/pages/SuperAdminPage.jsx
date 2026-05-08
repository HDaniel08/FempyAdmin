import { useEffect, useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  createPlatformTenant,
  archiveContentItem,
  createContentItem,
  deleteContentItem,
  exportTenantActivityCsv,
  getContentItems,
  getContentSurfaces,
  getContentTopics,
  getPlatformAudit,
  getPlatformCampaigns,
  getPlatformTenants,
  getSuperAdminDashboard,
  getTenantActivity,
  getTenantActivityAlerts,
  getTenantActivityDashboard,
  getTenantInspector,
  getTenantUsage,
  previewPlatformPush,
  sendPlatformPush,
  startTenantImpersonation,
  updateContentItem,
  updateTenantAppAccess,
  updateTenantInspectorUser,
} from '../api/superAdminApi';
import { useAuth } from '../context/authStore';
import { useSuperAdmin } from '../context/useSuperAdmin';

const emptyTenantForm = {
  tenantName: '',
  slug: '',
  adminName: '',
  adminEmail: '',
  adminPassword: '',
};

const inspectorTabs = [
  { id: 'users', label: 'Userek' },
  { id: 'usage', label: 'App idÅ‘' },
  { id: 'activity', label: 'Aktivitás' },
];

const defaultActivityFilters = {
  category: '',
  event: '',
  userId: '',
  entityType: '',
  entityId: '',
  limit: 80,
};

const emptyContentForm = {
  id: null,
  surfaceKey: 'leadership_self',
  title: '',
  description: '',
  type: 'video',
  duration: 10,
  url: '',
  source: '',
  thumbnail: '',
  topicId: '',
  topicName: '',
  topicSlug: '',
  status: 'published',
  language: 'hu',
  sortOrder: 100,
};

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

function formatDay(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('hu-HU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));
}

function cleanFilters(filters) {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== null)
  );
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function formatDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours) return `${hours} Ã³ ${minutes} p`;
  return `${minutes} p`;
}

const superAdminNavItems = [
  { to: '/super-admin/dashboard', label: 'Dashboard' },
  { to: '/super-admin/inspector', label: 'Inspector' },
  { to: '/super-admin/content', label: 'Kontent' },
  { to: '/super-admin/tenants', label: 'Tenantok' },
  { to: '/super-admin/campaigns', label: 'Kampanyok' },
  { to: '/super-admin/push', label: 'Push' },
  { to: '/super-admin/audit', label: 'Audit' },
];

export default function SuperAdminPage({ view = 'inspector' }) {
  const { user, logout } = useSuperAdmin();
  const { setImpersonatedSession } = useAuth();
  const navigate = useNavigate();
  const [tenants, setTenants] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [auditRows, setAuditRows] = useState([]);
  const [auditFilters, setAuditFilters] = useState({ tenantId: '', category: '', event: '', limit: 100 });
  const [campaigns, setCampaigns] = useState([]);
  const [contentItems, setContentItems] = useState([]);
  const [contentTopics, setContentTopics] = useState([]);
  const [contentSurfaces, setContentSurfaces] = useState([]);
  const [contentForm, setContentForm] = useState(emptyContentForm);
  const [contentFilter, setContentFilter] = useState({
    surfaceKey: 'leadership_self',
    status: '',
    type: '',
    topicId: '',
  });
  const [tenantForm, setTenantForm] = useState(emptyTenantForm);
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState('');
  const [tenantSort, setTenantSort] = useState('createdAt');
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [inspector, setInspector] = useState(null);
  const [inspectorLoading, setInspectorLoading] = useState(false);
  const [inspectorTab, setInspectorTab] = useState('users');
  const [userSearch, setUserSearch] = useState('');
  const [activityFilters, setActivityFilters] = useState(defaultActivityFilters);
  const [activityRows, setActivityRows] = useState([]);
  const [activityDashboard, setActivityDashboard] = useState(null);
  const [activityAlerts, setActivityAlerts] = useState([]);
  const [usageData, setUsageData] = useState(null);
  const [usageDays, setUsageDays] = useState(7);
  const [impersonationTarget, setImpersonationTarget] = useState(null);
  const [impersonationReason, setImpersonationReason] = useState('');
  const [push, setPush] = useState({
    title: '',
    body: '',
    tenantId: '',
    positionId: '',
    role: '',
    isLeader: '',
    appAccessEnabled: '',
    hasDevice: true,
    pendingDailyQuestion: '',
    campaignKey: '',
  });
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  async function load(preferredTenantId = selectedTenantId) {
    setLoading(true);
    const [tenantData, campaignData, dashboardData, auditData] = await Promise.all([
      getPlatformTenants(),
      getPlatformCampaigns(),
      getSuperAdminDashboard(),
      getPlatformAudit(auditFilters),
    ]);
    setTenants(tenantData);
    setCampaigns(campaignData);
    setDashboard(dashboardData);
    setAuditRows(auditData);
    const nextTenantId = preferredTenantId || tenantData[0]?.id || '';
    setSelectedTenantId(nextTenantId);
    setLoading(false);
    await loadContent();
    if (nextTenantId) await loadInspector(nextTenantId);
  }

  async function loadContent(filters = contentFilter) {
    const [surfaces, topics, items] = await Promise.all([
      getContentSurfaces(),
      getContentTopics(),
      getContentItems(cleanFilters(filters)),
    ]);
    setContentSurfaces(surfaces);
    setContentTopics(topics);
    setContentItems(items);
  }

  async function loadInspector(tenantId) {
    setInspectorLoading(true);
    try {
      const data = await getTenantInspector(tenantId);
      setInspector(data);
      await Promise.all([
        loadActivityBundle(tenantId, activityFilters),
        loadUsage(tenantId, usageDays),
      ]);
    } finally {
      setInspectorLoading(false);
    }
  }

  async function loadActivityBundle(tenantId, filters = activityFilters) {
    const [rows, dashboard, alerts] = await Promise.all([
      getTenantActivity(tenantId, cleanFilters(filters)),
      getTenantActivityDashboard(tenantId, { days: 30 }),
      getTenantActivityAlerts(tenantId),
    ]);
    setActivityRows(rows);
    setActivityDashboard(dashboard);
    setActivityAlerts(alerts);
  }

  async function loadUsage(tenantId, days = usageDays) {
    setUsageData(await getTenantUsage(tenantId, { days }));
  }

  async function loadAudit(filters = auditFilters) {
    setAuditRows(await getPlatformAudit(cleanFilters(filters)));
  }

  useEffect(() => {
    load().catch((err) => {
      setMessage(err?.response?.data?.message || err.message || 'Betöltési hiba.');
      setLoading(false);
      setInspectorLoading(false);
    });
  }, []);

  const filters = useMemo(() => {
    const result = {};
    if (push.tenantId) result.tenantId = push.tenantId;
    if (push.positionId) result.positionId = push.positionId;
    if (push.role) result.role = push.role;
    if (push.isLeader !== '') result.isLeader = push.isLeader === 'true';
    if (push.appAccessEnabled !== '') {
      result.appAccessEnabled = push.appAccessEnabled === 'true';
    }
    if (push.hasDevice) result.hasDevice = true;
    if (push.pendingDailyQuestion !== '') {
      result.pendingDailyQuestion = push.pendingDailyQuestion === 'true';
    }
    if (push.campaignKey) result.campaignKey = push.campaignKey;
    return result;
  }, [push]);

  const positionOptions = useMemo(() => {
    const relevantTenants = push.tenantId
      ? tenants.filter((tenant) => tenant.id === push.tenantId)
      : tenants;

    return relevantTenants.flatMap((tenant) =>
      (tenant.positions ?? []).map((position) => ({
        ...position,
        tenantName: tenant.name,
      }))
    );
  }, [push.tenantId, tenants]);

  const inspectorUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    const users = inspector?.users ?? [];
    if (!query) return users;
    return users.filter((item) => {
      const haystack = [
        item.firstName,
        item.lastName,
        item.email,
        item.role,
        item.position?.name,
        item.profile?.nickname,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [inspector?.users, userSearch]);

  const filteredTenants = useMemo(() => {
    const query = tenantSearch.trim().toLowerCase();
    const result = tenants.filter((tenant) => {
      const matchesQuery = !query || [tenant.name, tenant.slug]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query);
      const matchesStatus =
        !tenantStatusFilter ||
        (tenantStatusFilter === 'active' && tenant.appAccessEnabled) ||
        (tenantStatusFilter === 'disabled' && !tenant.appAccessEnabled) ||
        (tenantStatusFilter === 'problem' && (
          (tenant.health?.failedNotificationJobs ?? 0) > 0 ||
          (tenant.health?.pendingDispatches ?? 0) > 0
        ));
      return matchesQuery && matchesStatus;
    });

    return [...result].sort((a, b) => {
      if (tenantSort === 'name') return a.name.localeCompare(b.name);
      if (tenantSort === 'lastApp') {
        return new Date(b.health?.lastAppActivityAt ?? 0) - new Date(a.health?.lastAppActivityAt ?? 0);
      }
      if (tenantSort === 'usage') {
        return (b.health?.todayUsageSeconds ?? 0) - (a.health?.todayUsageSeconds ?? 0);
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [tenants, tenantSearch, tenantStatusFilter, tenantSort]);

  async function handleCreateTenant(e) {
    e.preventDefault();
    setMessage('');
    const created = await createPlatformTenant(tenantForm);
    setTenantForm(emptyTenantForm);
    setMessage('Tenant létrehozva.');
    await load(created?.tenant?.id);
  }

  async function handleTenantSelect(tenantId) {
    setSelectedTenantId(tenantId);
    setUserSearch('');
    setActivityFilters(defaultActivityFilters);
    if (tenantId) await loadInspector(tenantId);
  }

  async function handleToggleTenant(tenant) {
    setMessage('');
    await updateTenantAppAccess(tenant.id, !tenant.appAccessEnabled);
    setMessage('App hozzáférés frissítve.');
    await load(tenant.id);
  }

  function openImpersonation(tenant) {
    setMessage('');
    setImpersonationTarget(tenant);
    setImpersonationReason('');
  }

  async function handleStartImpersonation(e) {
    e.preventDefault();
    if (!impersonationTarget?.id) return;
    const reason = impersonationReason.trim();
    if (!reason) {
      setMessage('Support ok megadasa kotelezo.');
      return;
    }

    try {
      const data = await startTenantImpersonation(impersonationTarget.id, { reason });
      setImpersonatedSession(data);
      navigate('/dashboard');
    } catch (err) {
      setMessage(err?.response?.data?.message || err.message || 'Belepesi hiba.');
    }
  }

  async function handleInspectorTenantToggle() {
    if (!inspector?.tenant) return;
    await updateTenantAppAccess(
      inspector.tenant.id,
      !inspector.tenant.appAccessEnabled
    );
    setMessage('Tenant app hozzáférés frissítve.');
    await load(inspector.tenant.id);
  }

  async function handleInspectorUserUpdate(userId, payload) {
    if (!selectedTenantId) return;
    await updateTenantInspectorUser(selectedTenantId, userId, payload);
    setMessage('Felhasználó frissítve.');
    await loadInspector(selectedTenantId);
  }

  async function handleActivityFilterChange(nextFilters) {
    setActivityFilters(nextFilters);
    if (selectedTenantId) await loadActivityBundle(selectedTenantId, nextFilters);
  }

  async function handleUsageDaysChange(days) {
    const nextDays = Number(days);
    setUsageDays(nextDays);
    if (selectedTenantId) await loadUsage(selectedTenantId, nextDays);
  }

  async function handleExportActivity() {
    if (!selectedTenantId) return;
    const blob = await exportTenantActivityCsv(selectedTenantId, cleanFilters(activityFilters));
    downloadBlob(blob, `tenant-activity-${selectedTenantId}.csv`);
  }

  async function handleAuditFilterChange(nextFilters) {
    setAuditFilters(nextFilters);
    await loadAudit(nextFilters);
  }

  async function handleContentFilterChange(nextFilter) {
    setContentFilter(nextFilter);
    await loadContent(nextFilter);
  }

  async function handleSubmitContent(e) {
    e.preventDefault();
    const payload = {
      ...contentForm,
      duration: Number(contentForm.duration),
      sortOrder: Number(contentForm.sortOrder),
      thumbnail: contentForm.thumbnail || null,
      topicId: contentForm.topicId || undefined,
      topicName: contentForm.topicId ? undefined : contentForm.topicName,
      topicSlug: contentForm.topicId ? undefined : contentForm.topicSlug,
    };

    if (contentForm.id) {
      await updateContentItem(contentForm.id, payload);
      setMessage('Kontent frissitve.');
    } else {
      await createContentItem(payload);
      setMessage('Kontent letrehozva.');
    }

    setContentForm(emptyContentForm);
    await loadContent();
  }

  function handleEditContent(item) {
    setContentForm({
      id: item.id,
      surfaceKey: item.surface?.key ?? 'leadership_self',
      title: item.title,
      description: item.description,
      type: item.type,
      duration: item.duration,
      url: item.url,
      source: item.source,
      thumbnail: item.thumbnail ?? '',
      topicId: item.topicId ?? '',
      topicName: item.topic?.name ?? '',
      topicSlug: item.topic?.slug ?? '',
      status: item.status,
      language: item.language,
      sortOrder: item.sortOrder,
    });
  }

  async function handleArchiveContent(id) {
    await archiveContentItem(id);
    setMessage('Kontent archivalva.');
    await loadContent();
  }

  async function handleDeleteContent(id) {
    await deleteContentItem(id);
    setMessage('Kontent torolve.');
    await loadContent();
  }

  async function handlePreviewPush() {
    setPreview(await previewPlatformPush(filters));
  }

  async function handleSendPush(e) {
    e.preventDefault();
    const res = await sendPlatformPush({
      title: push.title,
      body: push.body,
      filters,
    });
    setMessage(`${res.queuedJobs} push job sorba állítva.`);
    setPreview({ count: res.targetedUsers });
    if (selectedTenantId) await loadInspector(selectedTenantId);
  }

  return (
    <main className="super-admin-layout">
      <aside className="super-admin-sidebar">
        <div className="super-admin-brand">
          <span>Fempy</span>
          <strong>Superadmin</strong>
        </div>
        <nav className="super-admin-sidebar-nav">
          {superAdminNavItems.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button className="ghost-button" onClick={logout}>Kilepes</button>
      </aside>

      <section className="super-admin-shell">
      <header className="super-admin-header">
        <div>
          <h1>Superadmin</h1>
          <p>{user?.name} · platform szintű kezelés</p>
        </div>
        <button className="ghost-button" onClick={logout}>Kilépés</button>
      </header>

      {message ? <div className="form-success">{message}</div> : null}
      {loading ? <div className="page-state">Betöltés...</div> : null}

      <section className="super-grid">
        {view === 'dashboard' ? (
          <SuperAdminDashboard data={dashboard} />
        ) : null}

        {view === 'audit' ? (
          <AuditPage
            rows={auditRows}
            tenants={tenants}
            filters={auditFilters}
            onFilterChange={handleAuditFilterChange}
          />
        ) : null}

        {view === 'content' ? (
        <ContentManager
          items={contentItems}
          topics={contentTopics}
          surfaces={contentSurfaces}
          form={contentForm}
          setForm={setContentForm}
          filter={contentFilter}
          onFilterChange={handleContentFilterChange}
          onSubmit={handleSubmitContent}
          onEdit={handleEditContent}
          onArchive={handleArchiveContent}
          onDelete={handleDeleteContent}
        />
        ) : null}

        {view === 'inspector' ? (
        <div className="dashboard-section">
          <div className="page-header">
            <div>
              <h1>Tenant inspector</h1>
              <p>Tenant szintű áttekintés, user státuszok és friss aktivitások ellenőrzése.</p>
            </div>
            <div className="inspector-actions">
              <select
                value={selectedTenantId}
                onChange={(e) => handleTenantSelect(e.target.value)}
              >
                <option value="">Tenant választása</option>
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
                ))}
              </select>
              <button
                className="secondary-button"
                onClick={() => selectedTenantId && loadInspector(selectedTenantId)}
                disabled={!selectedTenantId || inspectorLoading}
              >
                Frissítés
              </button>
              <button
                className="primary-button"
                onClick={() => inspector?.tenant && openImpersonation(inspector.tenant)}
                disabled={!inspector?.tenant}
              >
                Belepes tenantba
              </button>
            </div>
          </div>

          {inspectorLoading ? <div className="page-state">Inspector betöltése...</div> : null}
          {!inspectorLoading && inspector ? (
            <TenantInspector
              data={inspector}
              tab={inspectorTab}
              setTab={setInspectorTab}
              users={inspectorUsers}
              userSearch={userSearch}
              setUserSearch={setUserSearch}
              onTenantToggle={handleInspectorTenantToggle}
              onUserUpdate={handleInspectorUserUpdate}
              activityRows={activityRows}
              activityDashboard={activityDashboard}
              activityAlerts={activityAlerts}
              activityFilters={activityFilters}
              onActivityFilterChange={handleActivityFilterChange}
              onExportActivity={handleExportActivity}
              usageData={usageData}
              usageDays={usageDays}
              onUsageDaysChange={handleUsageDaysChange}
            />
          ) : null}
          {!loading && !inspectorLoading && !inspector ? (
            <div className="page-state">Válassz tenantot az inspector megnyitásához.</div>
          ) : null}
        </div>
        ) : null}

        {view === 'tenants' ? (
        <div className="dashboard-section">
          <div className="page-header">
            <div>
              <h1>Tenantok</h1>
              <p>Létrehozás és app hozzáférés kézi kapcsolása.</p>
            </div>
          </div>

          <div className="activity-filter-card">
            <input value={tenantSearch} onChange={(e) => setTenantSearch(e.target.value)} placeholder="Kereses nev vagy slug alapjan" />
            <select value={tenantStatusFilter} onChange={(e) => setTenantStatusFilter(e.target.value)}>
              <option value="">Minden tenant</option>
              <option value="active">Aktiv app</option>
              <option value="disabled">Letiltott app</option>
              <option value="problem">Problemas</option>
            </select>
            <select value={tenantSort} onChange={(e) => setTenantSort(e.target.value)}>
              <option value="createdAt">Legujabb</option>
              <option value="name">Nev</option>
              <option value="lastApp">Utolso app aktivitas</option>
              <option value="usage">Mai app ido</option>
            </select>
          </div>

          <form className="modal-form" onSubmit={handleCreateTenant}>
            <div className="form-grid two">
              <label>Tenant név<input value={tenantForm.tenantName} onChange={(e) => setTenantForm((p) => ({ ...p, tenantName: e.target.value }))} required /></label>
              <label>Slug<input value={tenantForm.slug} onChange={(e) => setTenantForm((p) => ({ ...p, slug: e.target.value }))} required /></label>
              <label>Admin neve<input value={tenantForm.adminName} onChange={(e) => setTenantForm((p) => ({ ...p, adminName: e.target.value }))} required /></label>
              <label>Admin email<input type="email" value={tenantForm.adminEmail} onChange={(e) => setTenantForm((p) => ({ ...p, adminEmail: e.target.value }))} required /></label>
              <label>Admin jelszó<input type="password" value={tenantForm.adminPassword} onChange={(e) => setTenantForm((p) => ({ ...p, adminPassword: e.target.value }))} required /></label>
            </div>
            <button className="primary-button">Tenant létrehozása</button>
          </form>

          <div className="table-card">
            <table className="admin-table">
              <thead>
                <tr><th>Név</th><th>Slug</th><th>Userek</th><th>App</th><th></th></tr>
              </thead>
              <tbody>
                {filteredTenants.map((tenant) => (
                  <tr key={tenant.id}>
                    <td><strong>{tenant.name}</strong></td>
                    <td>{tenant.slug}</td>
                    <td>{tenant._count?.users ?? 0}</td>
                    <td>
                      <small>
                        Admin login: {formatDate(tenant.health?.lastAdminLoginAt)}<br />
                        App: {formatDate(tenant.health?.lastAppActivityAt)}<br />
                        Eszkoz: {tenant.health?.activeDevices ?? 0} · ma: {formatDuration(tenant.health?.todayUsageSeconds ?? 0)}<br />
                        Pending: {tenant.health?.pendingDispatches ?? 0} · failed push: {tenant.health?.failedNotificationJobs ?? 0}
                      </small>
                    </td>
                    <td>
                      <span className={`status-pill ${tenant.appAccessEnabled ? 'active' : 'inactive'}`}>
                        {tenant.appAccessEnabled ? 'aktív' : 'letiltva'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button className="table-action-button" onClick={() => {
                          handleTenantSelect(tenant.id);
                          navigate('/super-admin/inspector');
                        }}>
                          Inspector
                        </button>
                        <button className="table-action-button" onClick={() => openImpersonation(tenant)}>
                          Belepes
                        </button>
                        <button className="table-action-button" onClick={() => handleToggleTenant(tenant)}>
                          {tenant.appAccessEnabled ? 'App tiltása' : 'App engedélyezése'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!filteredTenants.length ? (
                  <tr><td className="empty-table" colSpan="6">Nincs talalat.</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
        ) : null}

        {view === 'campaigns' ? (
        <div className="dashboard-section">
          <h1>Kampányok</h1>
          <div className="table-card">
            <table className="admin-table">
              <thead><tr><th>Kampány</th><th>Tenant</th><th>Téma</th><th>Kérdés</th><th>Kitöltés</th></tr></thead>
              <tbody>
                {campaigns.map((campaign) => (
                  <tr key={campaign.id}>
                    <td><strong>{campaign.name}</strong><small>{campaign.campaignKey}</small></td>
                    <td>{campaign.tenantName}</td>
                    <td>{campaign.topicName}</td>
                    <td>{campaign.questionCount}</td>
                    <td>{campaign.filledCount} válasz</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        ) : null}

        {view === 'push' ? (
        <div className="dashboard-section">
          <h1>Push küldés</h1>
          <form className="modal-form" onSubmit={handleSendPush}>
            <label>Cím<input value={push.title} onChange={(e) => setPush((p) => ({ ...p, title: e.target.value }))} required /></label>
            <label>Szöveg<textarea value={push.body} onChange={(e) => setPush((p) => ({ ...p, body: e.target.value }))} required /></label>
            <div className="form-grid three">
              <label>Tenant<select value={push.tenantId} onChange={(e) => setPush((p) => ({ ...p, tenantId: e.target.value }))}><option value="">Összes</option>{tenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
              <label>Pozíció<select value={push.positionId} onChange={(e) => setPush((p) => ({ ...p, positionId: e.target.value }))}><option value="">Mind</option>{positionOptions.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.tenantName}</option>)}</select></label>
              <label>Role<select value={push.role} onChange={(e) => setPush((p) => ({ ...p, role: e.target.value }))}><option value="">Mind</option><option value="USER">USER</option><option value="LEADER">LEADER</option><option value="ADMIN">ADMIN</option></select></label>
              <label>Leader<select value={push.isLeader} onChange={(e) => setPush((p) => ({ ...p, isLeader: e.target.value }))}><option value="">Mind</option><option value="true">Igen</option><option value="false">Nem</option></select></label>
              <label>App státusz<select value={push.appAccessEnabled} onChange={(e) => setPush((p) => ({ ...p, appAccessEnabled: e.target.value }))}><option value="">Mind</option><option value="true">Aktív tenant</option><option value="false">Tiltott tenant</option></select></label>
              <label>Pending kérdés<select value={push.pendingDailyQuestion} onChange={(e) => setPush((p) => ({ ...p, pendingDailyQuestion: e.target.value }))}><option value="">Mind</option><option value="true">Van pending</option><option value="false">Nincs pending</option></select></label>
              <label>Kampány<select value={push.campaignKey} onChange={(e) => setPush((p) => ({ ...p, campaignKey: e.target.value }))}><option value="">Mind</option>{campaigns.map((c) => <option key={c.id} value={c.campaignKey}>{c.name}</option>)}</select></label>
            </div>
            <label className="toggle-row">Csak regisztrált eszközzel rendelkező userek<input type="checkbox" checked={push.hasDevice} onChange={(e) => setPush((p) => ({ ...p, hasDevice: e.target.checked }))} /></label>
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={handlePreviewPush}>Célcsoport előnézet</button>
              <button className="primary-button">Push küldése</button>
            </div>
            {preview ? <div className="page-state">Célzott felhasználók: {preview.count}</div> : null}
          </form>
        </div>
        ) : null}
      </section>
      </section>

      {impersonationTarget ? (
        <div className="modal-backdrop">
          <section className="modal-card">
            <div className="modal-header">
              <div>
                <h2>Belepes tenantba</h2>
                <p>{impersonationTarget.name} admin feluletenek megnyitasa.</p>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={() => setImpersonationTarget(null)}
              >
                x
              </button>
            </div>

            <form className="modal-form" onSubmit={handleStartImpersonation}>
              <label>
                Support ok
                <textarea
                  value={impersonationReason}
                  onChange={(e) => setImpersonationReason(e.target.value)}
                  placeholder="Pl. ticket szam, hibajegy vagy rovid indoklas"
                  required
                />
              </label>
              <div className="modal-actions">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => setImpersonationTarget(null)}
                >
                  Megse
                </button>
                <button className="primary-button">Belepes</button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </main>
  );
}

function SuperAdminDashboard({ data }) {
  const stats = data?.stats ?? {};
  return (
    <div className="dashboard-section">
      <div className="page-header">
        <div>
          <h1>Platform dashboard</h1>
          <p>Gyors superadmin attekintes tenant, app es audit adatokbol.</p>
        </div>
      </div>
      <div className="inspector-stat-grid compact">
        <StatCard label="Tenantok" value={stats.tenants ?? 0} detail="osszes tenant" />
        <StatCard label="Aktiv userek" value={stats.activeUsers ?? 0} detail="nem torolt user" />
        <StatCard label="Ma aktiv app userek" value={stats.todayActiveAppUsers ?? 0} detail="utolso 24 ora" />
        <StatCard label="Mai app ido" value={formatDuration(stats.todayUsageSeconds ?? 0)} detail="osszes tenant" />
      </div>
      <div className="inspector-two-column">
        <div className="inspector-list">
          <h3>Utolso tenant belepesek</h3>
          {(data?.recentImpersonations ?? []).map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <strong>{item.tenant?.name ?? '-'}</strong>
              <span>{formatDate(item.createdAt)} · {item.user?.email ?? ''}</span>
              <p>{item.metadata?.reason ?? '-'}</p>
            </div>
          ))}
          {!(data?.recentImpersonations ?? []).length ? <div className="page-state">Nincs belepes.</div> : null}
        </div>
        <div className="inspector-list">
          <h3>Kritikus jelzesek</h3>
          {(data?.criticalAlerts ?? []).map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <strong>{item.title}</strong>
              <span>{item.tenant?.name ?? '-'} · {formatDate(item.createdAt)}</span>
              <p>{item.detail}</p>
            </div>
          ))}
          {!(data?.criticalAlerts ?? []).length ? <div className="page-state">Nincs kritikus jelzes.</div> : null}
        </div>
      </div>
    </div>
  );
}

function AuditPage({ rows, tenants, filters, onFilterChange }) {
  function updateFilter(key, value) {
    onFilterChange({ ...filters, [key]: value });
  }

  return (
    <div className="dashboard-section">
      <div className="page-header">
        <div>
          <h1>Audit</h1>
          <p>Platform es tenant szintu admin muveletek visszakeresese.</p>
        </div>
      </div>
      <div className="activity-filter-card">
        <select value={filters.tenantId} onChange={(e) => updateFilter('tenantId', e.target.value)}>
          <option value="">Minden tenant</option>
          {tenants.map((tenant) => <option key={tenant.id} value={tenant.id}>{tenant.name}</option>)}
        </select>
        <select value={filters.category} onChange={(e) => updateFilter('category', e.target.value)}>
          <option value="">Minden kategoria</option>
          <option value="AUDIT">AUDIT</option>
          <option value="APP">APP</option>
          <option value="SYSTEM">SYSTEM</option>
        </select>
        <input value={filters.event} onChange={(e) => updateFilter('event', e.target.value)} placeholder="Esemeny keresese" />
      </div>
      <div className="table-card">
        <table className="admin-table">
          <thead><tr><th>Ido</th><th>Tenant</th><th>Esemeny</th><th>Actor/User</th><th>Reszlet</th></tr></thead>
          <tbody>
            {(rows ?? []).map((item) => (
              <tr key={item.id}>
                <td>{formatDate(item.createdAt)}</td>
                <td>{item.tenant?.name ?? '-'}</td>
                <td><strong>{item.event}</strong><small>{item.category} · {item.source}</small></td>
                <td>{item.user?.email ?? item.metadata?.actor?.id ?? '-'}</td>
                <td><small>{item.entityType ?? '-'} {item.entityId ?? ''}</small></td>
              </tr>
            ))}
            {!(rows ?? []).length ? <tr><td className="empty-table" colSpan="5">Nincs audit adat.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ContentManager({
  items,
  topics,
  surfaces,
  form,
  setForm,
  filter,
  onFilterChange,
  onSubmit,
  onEdit,
  onArchive,
  onDelete,
}) {
  function updateForm(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="dashboard-section">
      <div className="page-header">
        <div>
          <h1>Kontent</h1>
          <p>Appos tartalmak manualis kezelese, jelenleg a Leadership Self flowhoz.</p>
        </div>
        <div className="inspector-actions">
          <select
            value={filter.surfaceKey}
            onChange={(e) => onFilterChange({ ...filter, surfaceKey: e.target.value })}
          >
            <option value="">Minden felulet</option>
            {surfaces.map((surface) => (
              <option key={surface.id} value={surface.key}>{surface.name}</option>
            ))}
          </select>
          <select
            value={filter.status}
            onChange={(e) => onFilterChange({ ...filter, status: e.target.value })}
          >
            <option value="">Minden statusz</option>
            <option value="published">published</option>
            <option value="draft">draft</option>
            <option value="archived">archived</option>
          </select>
          <select
            value={filter.type}
            onChange={(e) => onFilterChange({ ...filter, type: e.target.value })}
          >
            <option value="">Minden tipus</option>
            <option value="video">video</option>
            <option value="article">article</option>
          </select>
        </div>
      </div>

      <form className="modal-form content-form" onSubmit={onSubmit}>
        <div className="form-grid three">
          <label>Felulet
            <select value={form.surfaceKey} onChange={(e) => updateForm('surfaceKey', e.target.value)}>
              {surfaces.map((surface) => (
                <option key={surface.id} value={surface.key}>{surface.name}</option>
              ))}
              {!surfaces.length ? <option value="leadership_self">Leadership Self</option> : null}
            </select>
          </label>
          <label>Tipus
            <select value={form.type} onChange={(e) => updateForm('type', e.target.value)}>
              <option value="video">video</option>
              <option value="article">article</option>
            </select>
          </label>
          <label>Statusz
            <select value={form.status} onChange={(e) => updateForm('status', e.target.value)}>
              <option value="published">published</option>
              <option value="draft">draft</option>
              <option value="archived">archived</option>
            </select>
          </label>
          <label>Cim<input value={form.title} onChange={(e) => updateForm('title', e.target.value)} required /></label>
          <label>Forras<input value={form.source} onChange={(e) => updateForm('source', e.target.value)} required /></label>
          <label>Ido percben<input type="number" min="1" value={form.duration} onChange={(e) => updateForm('duration', e.target.value)} required /></label>
          <label>URL<input value={form.url} onChange={(e) => updateForm('url', e.target.value)} required /></label>
          <label>Thumbnail URL<input value={form.thumbnail} onChange={(e) => updateForm('thumbnail', e.target.value)} /></label>
          <label>Sorrend<input type="number" value={form.sortOrder} onChange={(e) => updateForm('sortOrder', e.target.value)} /></label>
          <label>Meglevo temakor
            <select value={form.topicId} onChange={(e) => updateForm('topicId', e.target.value)}>
              <option value="">Uj temakor lent</option>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>{topic.name}</option>
              ))}
            </select>
          </label>
          <label>Uj temakor nev<input value={form.topicName} onChange={(e) => updateForm('topicName', e.target.value)} disabled={Boolean(form.topicId)} /></label>
          <label>Uj temakor slug<input value={form.topicSlug} onChange={(e) => updateForm('topicSlug', e.target.value)} disabled={Boolean(form.topicId)} /></label>
        </div>
        <label>Leiras<textarea value={form.description} onChange={(e) => updateForm('description', e.target.value)} required /></label>
        <div className="modal-actions">
          {form.id ? (
            <button type="button" className="secondary-button" onClick={() => setForm(emptyContentForm)}>Megse</button>
          ) : null}
          <button className="primary-button">{form.id ? 'Kontent mentese' : 'Kontent letrehozasa'}</button>
        </div>
      </form>

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr><th>Cim</th><th>Felulet</th><th>Temakor</th><th>Tipus</th><th>Statusz</th><th></th></tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.title}</strong><small>{item.source} · {item.duration} perc</small></td>
                <td>{item.surface?.name}</td>
                <td>{item.topic?.name ?? '-'}</td>
                <td>{item.type}</td>
                <td><span className={`status-pill ${item.status === 'published' ? 'active' : 'inactive'}`}>{item.status}</span></td>
                <td>
                  <div className="table-actions">
                    <button className="table-action-button" onClick={() => onEdit(item)}>Szerkesztes</button>
                    <button className="table-action-button" onClick={() => onArchive(item.id)}>Archiv</button>
                    <button className="table-action-button danger" onClick={() => onDelete(item.id)}>Torles</button>
                  </div>
                </td>
              </tr>
            ))}
            {!items.length ? (
              <tr><td className="empty-table" colSpan="6">Nincs kontent.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TenantInspector({
  data,
  tab,
  setTab,
  users,
  userSearch,
  setUserSearch,
  onTenantToggle,
  onUserUpdate,
  activityRows,
  activityDashboard,
  activityAlerts,
  activityFilters,
  onActivityFilterChange,
  onExportActivity,
  usageData,
  usageDays,
  onUsageDaysChange,
}) {
  const { tenant, overview, positions } = data;

  return (
    <div className="inspector-panel">
      <div className="inspector-tenant-header">
        <div>
          <h2>{tenant.name}</h2>
          <p>{tenant.slug} · létrehozva: {formatDate(tenant.createdAt)}</p>
        </div>
        <div className="table-actions">
          <span className={`status-pill ${tenant.appAccessEnabled ? 'active' : 'inactive'}`}>
            {tenant.appAccessEnabled ? 'app aktív' : 'app tiltva'}
          </span>
          <button className="table-action-button" onClick={onTenantToggle}>
            {tenant.appAccessEnabled ? 'App tiltása' : 'App engedélyezése'}
          </button>
        </div>
      </div>

      <div className="inspector-stat-grid">
        <StatCard label="Aktív userek" value={overview.users.active} detail={`${overview.users.inactive} inaktív`} />
        <StatCard label="Adminok" value={overview.users.admins} detail={`${overview.users.leaders} leader`} />
        <StatCard label="Eszközök" value={overview.devices} detail={`${overview.positions} pozíció`} />
        <StatCard label="Mai mood" value={overview.dailyMood.todayAnswers} detail={`30 nap avg: ${overview.dailyMood.last30DaysAverage ?? '-'}`} />
        <StatCard label="Pending kérdés" value={overview.dailyQuestions.pendingAnswers} detail={`${overview.dailyQuestions.dispatches} kiküldés`} />
        <StatCard label="Kampányok" value={overview.dailyQuestions.campaigns} detail={`${overview.dailyQuestions.schedules} schedule`} />
      </div>

      <div className="inspector-tabs">
        {inspectorTabs.map((item) => (
          <button
            key={item.id}
            className={tab === item.id ? 'active' : ''}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'users' ? (
        <UsersInspector
          users={users}
          positions={positions}
          userSearch={userSearch}
          setUserSearch={setUserSearch}
          onUserUpdate={onUserUpdate}
        />
      ) : null}

      {tab === 'activity' ? (
        <ActivityInspectorV2
          data={data}
          rows={activityRows}
          dashboard={activityDashboard}
          alerts={activityAlerts}
          filters={activityFilters}
          onFilterChange={onActivityFilterChange}
          onExport={onExportActivity}
        />
      ) : null}
      {tab === 'usage' ? (
        <UsageInspector
          data={usageData}
          days={usageDays}
          onDaysChange={onUsageDaysChange}
        />
      ) : null}
    </div>
  );
}

function StatCard({ label, value, detail }) {
  return (
    <div className="inspector-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function UsersInspector({ users, positions, userSearch, setUserSearch, onUserUpdate }) {
  return (
    <div className="inspector-tab-panel">
      <div className="toolbar-card">
        <input
          value={userSearch}
          onChange={(e) => setUserSearch(e.target.value)}
          placeholder="Keresés név, email, szerepkör vagy pozíció alapján"
        />
        <span>{users.length} találat</span>
      </div>
      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Felhasználó</th>
              <th>Szerep</th>
              <th>Pozíció</th>
              <th>Profil</th>
              <th>Aktivitás</th>
              <th>Művelet</th>
            </tr>
          </thead>
          <tbody>
            {users.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.lastName} {item.firstName}</strong>
                  <small>{item.email}</small>
                  {item.isDeleted ? <small className="danger-text">deaktivált</small> : null}
                </td>
                <td>
                  <select
                    className="inline-select"
                    value={item.role}
                    onChange={(e) => onUserUpdate(item.id, { role: e.target.value })}
                  >
                    <option value="USER">USER</option>
                    <option value="LEADER">LEADER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  <label className="inline-check">
                    <input
                      type="checkbox"
                      checked={item.isLeader}
                      onChange={(e) => onUserUpdate(item.id, { isLeader: e.target.checked })}
                    />
                    Leader
                  </label>
                </td>
                <td>
                  <select
                    className="inline-select"
                    value={item.positionId ?? ''}
                    onChange={(e) => onUserUpdate(item.id, { positionId: e.target.value || null })}
                  >
                    <option value="">Nincs pozíció</option>
                    {positions.map((position) => (
                      <option key={position.id} value={position.id}>{position.name}</option>
                    ))}
                  </select>
                </td>
                <td>
                  <strong>{item.profile?.nickname || '-'}</strong>
                  <small>{item.profile?.onHoliday ? 'szabadságon' : 'elérhető'} · {item.profile?.dailyNotification ? 'daily push on' : 'daily push off'}</small>
                </td>
                <td>
                  <strong>{item._count?.devices ?? 0} eszköz</strong>
                  <small>{item._count?.moods ?? 0} mood · {item._count?.answers ?? 0} válasz</small>
                  <small>frissítve: {formatDate(item.updatedAt)}</small>
                </td>
                <td>
                  <button
                    className={`table-action-button ${item.isDeleted ? '' : 'danger'}`}
                    onClick={() => onUserUpdate(item.id, { isDeleted: !item.isDeleted })}
                  >
                    {item.isDeleted ? 'Aktiválás' : 'Deaktiválás'}
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 ? (
              <tr>
                <td className="empty-table" colSpan="6">Nincs találat.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// eslint-disable-next-line no-unused-vars
function ActivityInspector({ data }) {
  return (
    <div className="inspector-activity-layout">
      <div className="inspector-list">
        <h3>Activity timeline</h3>
        {(data.recentActivity ?? []).map((item) => (
          <div className="inspector-list-row" key={item.id}>
            <div>
              <strong>{item.event}</strong>
              <span>
                {formatDate(item.createdAt)} · {item.source}
                {item.user ? ` · ${item.user.lastName} ${item.user.firstName}` : ''}
              </span>
              <p>
                {item.entityType || 'EVENT'}
                {item.entityId ? ` · ${item.entityId}` : ''}
              </p>
            </div>
          </div>
        ))}
        {(data.recentActivity ?? []).length === 0 ? <div className="page-state">Nincs activity adat.</div> : null}
      </div>

      <div className="inspector-two-column">
        <div className="inspector-list">
          <h3>Friss mood bejegyzések</h3>
          {data.recentMoods.map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <div>
                <strong>{item.user.lastName} {item.user.firstName}</strong>
                <span>{formatDay(item.date)} · mood: {item.mood}</span>
                {item.comment ? <p>{item.comment}</p> : null}
              </div>
            </div>
          ))}
          {data.recentMoods.length === 0 ? <div className="page-state">Nincs mood adat.</div> : null}
        </div>

        <div className="inspector-list">
          <h3>Daily question kiküldések</h3>
          {data.recentDispatches.map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <div>
                <strong>{item.question.question}</strong>
                <span>{item.question.topic} · {formatDate(item.sentAt)}</span>
                <p>{item._count.answers} válasz · {item.pushSent ? 'push elküldve' : 'push nélkül'}</p>
              </div>
            </div>
          ))}
          {data.recentDispatches.length === 0 ? <div className="page-state">Nincs kiküldés.</div> : null}
        </div>
      </div>
    </div>
  );
}

function UsageInspector({ data, days, onDaysChange }) {
  const summary = data?.summary ?? {};
  const ranking = data?.ranking ?? [];
  const daily = data?.daily ?? [];

  return (
    <div className="inspector-activity-layout">
      <div className="activity-filter-card">
        <strong>Appban tÃ¶ltÃ¶tt idÅ‘</strong>
        <select value={days} onChange={(e) => onDaysChange(e.target.value)}>
          <option value={1}>Ma</option>
          <option value={7}>7 nap</option>
          <option value={30}>30 nap</option>
          <option value={90}>90 nap</option>
        </select>
      </div>

      <div className="inspector-stat-grid compact">
        <StatCard label="Ã–sszidÅ‘" value={formatDuration(summary.totalSeconds)} detail={`${summary.totalSessions ?? 0} session`} />
        <StatCard label="AktÃ­v userek" value={summary.activeUsers ?? 0} detail="mÃ©rt idÅ‘szakban" />
        <StatCard label="Ãtlag / user" value={formatDuration(summary.averagePerUserSeconds)} detail="aktÃ­v userenkÃ©nt" />
        <StatCard label="Ãtlag session" value={formatDuration(summary.averageSessionSeconds)} detail="session hossza" />
      </div>

      <div className="inspector-two-column">
        <div className="inspector-list">
          <h3>Napi trend</h3>
          {daily.map((item) => (
            <div className="inspector-list-row compact" key={item.date}>
              <strong>{item.date}</strong>
              <span>{formatDuration(item.totalSeconds)} Â· {item.users} user Â· {item.sessions} session</span>
            </div>
          ))}
          {!daily.length ? <div className="page-state">Nincs usage adat.</div> : null}
        </div>

        <div className="inspector-list">
          <h3>Tenant ranglista</h3>
          {ranking.map((item, index) => (
            <div className="inspector-list-row" key={item.user.id}>
              <div>
                <strong>{index + 1}. {item.user.lastName} {item.user.firstName}</strong>
                <span>{item.user.email} Â· {item.user.role}</span>
                <p>{formatDuration(item.totalSeconds)} Â· {item.sessions} session Â· Ã¡tlag {formatDuration(item.averageSessionSeconds)}</p>
                <small>UtolsÃ³ aktivitÃ¡s: {formatDate(item.lastSeenAt)}</small>
              </div>
            </div>
          ))}
          {!ranking.length ? <div className="page-state">Nincs ranglista adat.</div> : null}
        </div>
      </div>
    </div>
  );
}

function ActivityInspectorV2({
  data,
  rows,
  dashboard,
  alerts,
  filters,
  onFilterChange,
  onExport,
}) {
  const eventOptions = useMemo(() => {
    const events = new Set([...(data.recentActivity ?? []), ...(rows ?? [])].map((item) => item.event));
    return [...events].sort();
  }, [data.recentActivity, rows]);

  function updateFilter(key, value) {
    onFilterChange({ ...filters, [key]: value });
  }

  return (
    <div className="inspector-activity-layout">
      <div className="inspector-stat-grid compact">
        <StatCard label="Események" value={dashboard?.totals?.events ?? 0} detail="utolsó 30 nap" />
        <StatCard label="Aktív user" value={dashboard?.totals?.activeUsersWithActivity ?? 0} detail={`${dashboard?.totals?.activeUsers ?? 0} aktívból`} />
        {(dashboard?.byCategory ?? []).map((item) => (
          <StatCard key={item.category} label={item.category} value={item.count} detail="kategória" />
        ))}
      </div>

      <div className="alert-grid">
        {(alerts ?? []).map((alert) => (
          <div className={`alert-card ${alert.severity}`} key={alert.id}>
            <strong>{alert.title}</strong>
            <span>{alert.value}</span>
            <small>{alert.detail}</small>
          </div>
        ))}
      </div>

      <div className="activity-filter-card">
        <select value={filters.category} onChange={(e) => updateFilter('category', e.target.value)}>
          <option value="">Minden kategória</option>
          <option value="AUDIT">AUDIT</option>
          <option value="APP">APP</option>
          <option value="SYSTEM">SYSTEM</option>
        </select>
        <select value={filters.event} onChange={(e) => updateFilter('event', e.target.value)}>
          <option value="">Minden esemény</option>
          {eventOptions.map((event) => <option key={event} value={event}>{event}</option>)}
        </select>
        <select value={filters.userId} onChange={(e) => updateFilter('userId', e.target.value)}>
          <option value="">Minden user</option>
          {data.users.map((item) => (
            <option key={item.id} value={item.id}>{item.lastName} {item.firstName}</option>
          ))}
        </select>
        <input value={filters.entityType} onChange={(e) => updateFilter('entityType', e.target.value)} placeholder="Entity type" />
        <input value={filters.entityId} onChange={(e) => updateFilter('entityId', e.target.value)} placeholder="Entity id" />
        <button className="secondary-button" onClick={onExport}>CSV export</button>
      </div>

      <div className="inspector-list">
        <h3>Activity timeline</h3>
        {(rows ?? []).map((item) => (
          <div className="inspector-list-row" key={item.id}>
            <div>
              <strong>{item.event}</strong>
              <span>
                {formatDate(item.createdAt)} · {item.category} · {item.source}
                {item.user ? ` · ${item.user.lastName} ${item.user.firstName}` : ''}
              </span>
              <p>
                {item.entityType || 'EVENT'}
                {item.entityId ? ` · ${item.entityId}` : ''}
              </p>
            </div>
          </div>
        ))}
        {(rows ?? []).length === 0 ? <div className="page-state">Nincs activity adat.</div> : null}
      </div>

      <div className="inspector-two-column">
        <div className="inspector-list">
          <h3>Friss mood bejegyzések</h3>
          {data.recentMoods.map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <div>
                <strong>{item.user.lastName} {item.user.firstName}</strong>
                <span>{formatDay(item.date)} · mood: {item.mood}</span>
                {item.comment ? <p>{item.comment}</p> : null}
              </div>
            </div>
          ))}
          {data.recentMoods.length === 0 ? <div className="page-state">Nincs mood adat.</div> : null}
        </div>

        <div className="inspector-list">
          <h3>Daily question kiküldések</h3>
          {data.recentDispatches.map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <div>
                <strong>{item.question.question}</strong>
                <span>{item.question.topic} · {formatDate(item.sentAt)}</span>
                <p>{item._count.answers} válasz · {item.pushSent ? 'push elküldve' : 'push nélkül'}</p>
              </div>
            </div>
          ))}
          {data.recentDispatches.length === 0 ? <div className="page-state">Nincs kiküldés.</div> : null}
        </div>
      </div>
    </div>
  );
}
