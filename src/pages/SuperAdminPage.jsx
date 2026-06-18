import { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  createPlatformTenant,
  archiveContentItem,
  archiveContentTopic,
  createContentItem,
  createContentTopic,
  deleteContentItem,
  exportTenantActivityCsv,
  getContentItems,
  getContentSurfaces,
  getContentTopics,
  getDailyQuestionCampaigns,
  getAppVersionPolicy,
  getPlatformAudit,
  getPlatformCampaigns,
  getPlatformTenants,
  getBullmqTestStatus,
  getRedisHealth,
  getSuperAdminDashboard,
  getTenantActivity,
  getTenantActivityAlerts,
  getTenantActivityDashboard,
  getTenantInspector,
  getTenantUsage,
  previewPlatformPush,
  sendPlatformPush,
  sendSuperAdminTestEmail,
  startDailyQuestionCampaign,
  startTenantImpersonation,
  triggerBullmqTest,
  updateContentItem,
  updateContentTopic,
  updateDailyQuestionCampaignSchedule,
  updateAppVersionPolicy,
  updateTenantAppAccess,
  updateTenantInspectorUser,
} from "../api/superAdminApi";
import { useAuth } from "../context/authStore";
import { useSuperAdmin } from "../context/useSuperAdmin";

const emptyTenantForm = {
  tenantName: "",
  slug: "",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
};

const inspectorTabs = [
  { id: "users", label: "Felhasználók" },
  { id: "usage", label: "App idő" },
  { id: "activity", label: "Aktivitás" },
];

const defaultActivityFilters = {
  category: "",
  event: "",
  userId: "",
  entityType: "",
  entityId: "",
  limit: 80,
};

const emptyContentForm = {
  id: null,
  surfaceKey: "leadership_self",
  title: "",
  description: "",
  type: "video",
  duration: 10,
  url: "",
  source: "",
  thumbnail: "",
  topicId: "",
  topicName: "",
  topicSlug: "",
  status: "published",
  language: "hu",
  sortOrder: 100,
};

const emptyContentTopicForm = {
  id: null,
  name: "",
  slug: "",
  description: "",
  isActive: true,
};

function formatDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("hu-HU", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDay(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("hu-HU", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function cleanFilters(filters) {
  return Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== "" && value !== null,
    ),
  );
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function toAppVersionForm(policy) {
  if (!policy) return null;
  return {
    minIosVersion: policy.minIosVersion ?? "",
    minIosBuildNumber: String(policy.minIosBuildNumber ?? ""),
    latestIosVersion: policy.latestIosVersion ?? "",
    latestIosBuildNumber: String(policy.latestIosBuildNumber ?? ""),
    iosStoreUrl: policy.iosStoreUrl ?? "",
    minAndroidVersion: policy.minAndroidVersion ?? "",
    minAndroidVersionCode: String(policy.minAndroidVersionCode ?? ""),
    latestAndroidVersion: policy.latestAndroidVersion ?? "",
    latestAndroidVersionCode: String(policy.latestAndroidVersionCode ?? ""),
    androidStoreUrl: policy.androidStoreUrl ?? "",
    backendVersion: policy.backendVersion ?? "",
    forceUpdateMessage: policy.forceUpdateMessage ?? "",
  };
}

function formatDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours) return `${hours} ó ${minutes} p`;
  return `${minutes} p`;
}

const superAdminNavItems = [
  { to: "/super-admin/dashboard", label: "Áttekintés" },
  { to: "/super-admin/inspector", label: "Ellenőrzés" },
  { to: "/super-admin/content", label: "Tartalmak" },
  { to: "/super-admin/versions", label: "Verziók" },
  { to: "/super-admin/tenants", label: "Tenantok" },
  { to: "/super-admin/campaigns", label: "Kampányok" },
  { to: "/super-admin/daily-question-campaigns", label: "Kérdőív kampányok" },
  { to: "/super-admin/push", label: "Push" },
  { to: "/super-admin/email", label: "Email teszt" },
  { to: "/super-admin/audit", label: "Audit" },
];

export default function SuperAdminPage({ view = "inspector" }) {
  const { user, logout } = useSuperAdmin();
  const { setImpersonatedSession } = useAuth();
  const navigate = useNavigate();
  const [tenants, setTenants] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [appVersionPolicy, setAppVersionPolicy] = useState(null);
  const [appVersionForm, setAppVersionForm] = useState(null);
  const [auditRows, setAuditRows] = useState([]);
  const [auditFilters, setAuditFilters] = useState({
    tenantId: "",
    category: "",
    event: "",
    limit: 100,
  });
  const [campaigns, setCampaigns] = useState([]);
  const [dailyQuestionCampaignData, setDailyQuestionCampaignData] = useState({
    tenants: [],
    campaigns: [],
  });
  const [campaignTenantSelection, setCampaignTenantSelection] = useState({});
  const [contentItems, setContentItems] = useState([]);
  const [contentTopics, setContentTopics] = useState([]);
  const [contentSurfaces, setContentSurfaces] = useState([]);
  const [contentForm, setContentForm] = useState(emptyContentForm);
  const [contentTopicForm, setContentTopicForm] = useState(
    emptyContentTopicForm,
  );
  const [contentFilter, setContentFilter] = useState({
    surfaceKey: "leadership_self",
    status: "",
    type: "",
    topicId: "",
  });
  const [tenantForm, setTenantForm] = useState(emptyTenantForm);
  const [tenantSearch, setTenantSearch] = useState("");
  const [tenantStatusFilter, setTenantStatusFilter] = useState("");
  const [tenantSort, setTenantSort] = useState("createdAt");
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const [inspector, setInspector] = useState(null);
  const [inspectorLoading, setInspectorLoading] = useState(false);
  const [inspectorTab, setInspectorTab] = useState("users");
  const [userSearch, setUserSearch] = useState("");
  const [activityFilters, setActivityFilters] = useState(
    defaultActivityFilters,
  );
  const [activityRows, setActivityRows] = useState([]);
  const [activityDashboard, setActivityDashboard] = useState(null);
  const [activityAlerts, setActivityAlerts] = useState([]);
  const [usageData, setUsageData] = useState(null);
  const [usageDays, setUsageDays] = useState(7);
  const [impersonationTarget, setImpersonationTarget] = useState(null);
  const [impersonationReason, setImpersonationReason] = useState("");
  const [push, setPush] = useState({
    title: "",
    body: "",
    tenantId: "",
    positionId: "",
    role: "",
    isLeader: "",
    appAccessEnabled: "",
    hasDevice: true,
    pendingDailyQuestion: "",
    campaignKey: "",
  });
  const [preview, setPreview] = useState(null);
  const [redisHealth, setRedisHealth] = useState(null);
  const [redisChecking, setRedisChecking] = useState(false);
  const [bullmqTest, setBullmqTest] = useState(null);
  const [bullmqTesting, setBullmqTesting] = useState(false);
  const [testEmail, setTestEmail] = useState({
    email: user?.email ?? "",
    name: user?.name ?? "",
  });
  const [testEmailSending, setTestEmailSending] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function load(preferredTenantId = selectedTenantId) {
    setLoading(true);
    const [
      tenantData,
      campaignData,
      dailyQuestionCampaignData,
      dashboardData,
      appVersionData,
      auditData,
    ] = await Promise.all([
      getPlatformTenants(),
      getPlatformCampaigns(),
      getDailyQuestionCampaigns(),
      getSuperAdminDashboard(),
      getAppVersionPolicy(),
      getPlatformAudit(auditFilters),
    ]);
    setTenants(tenantData);
    setCampaigns(campaignData);
    setDailyQuestionCampaignData(dailyQuestionCampaignData);
    setDashboard(dashboardData);
    setAppVersionPolicy(appVersionData);
    setAppVersionForm(toAppVersionForm(appVersionData));
    setAuditRows(auditData);
    const nextTenantId = preferredTenantId || tenantData[0]?.id || "";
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
      setMessage(
        err?.response?.data?.message || err.message || "Betöltési hiba.",
      );
      setLoading(false);
      setInspectorLoading(false);
    });
  }, []);

  const filters = useMemo(() => {
    const result = {};
    if (push.tenantId) result.tenantId = push.tenantId;
    if (push.positionId) result.positionId = push.positionId;
    if (push.role) result.role = push.role;
    if (push.isLeader !== "") result.isLeader = push.isLeader === "true";
    if (push.appAccessEnabled !== "") {
      result.appAccessEnabled = push.appAccessEnabled === "true";
    }
    if (push.hasDevice) result.hasDevice = true;
    if (push.pendingDailyQuestion !== "") {
      result.pendingDailyQuestion = push.pendingDailyQuestion === "true";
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
      })),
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
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [inspector?.users, userSearch]);

  const filteredTenants = useMemo(() => {
    const query = tenantSearch.trim().toLowerCase();
    const result = tenants.filter((tenant) => {
      const matchesQuery =
        !query ||
        [tenant.name, tenant.slug]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      const matchesStatus =
        !tenantStatusFilter ||
        (tenantStatusFilter === "active" && tenant.appAccessEnabled) ||
        (tenantStatusFilter === "disabled" && !tenant.appAccessEnabled) ||
        (tenantStatusFilter === "problem" &&
          ((tenant.health?.failedNotificationJobs ?? 0) > 0 ||
            (tenant.health?.pendingDispatches ?? 0) > 0));
      return matchesQuery && matchesStatus;
    });

    return [...result].sort((a, b) => {
      if (tenantSort === "name") return a.name.localeCompare(b.name);
      if (tenantSort === "lastApp") {
        return (
          new Date(b.health?.lastAppActivityAt ?? 0) -
          new Date(a.health?.lastAppActivityAt ?? 0)
        );
      }
      if (tenantSort === "usage") {
        return (
          (b.health?.todayUsageSeconds ?? 0) -
          (a.health?.todayUsageSeconds ?? 0)
        );
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [tenants, tenantSearch, tenantStatusFilter, tenantSort]);

  async function handleCreateTenant(e) {
    e.preventDefault();
    setMessage("");
    const created = await createPlatformTenant(tenantForm);
    setTenantForm(emptyTenantForm);
    setMessage("Tenant létrehozva.");
    await load(created?.tenant?.id);
  }

  async function handleTenantSelect(tenantId) {
    setSelectedTenantId(tenantId);
    setUserSearch("");
    setActivityFilters(defaultActivityFilters);
    if (tenantId) await loadInspector(tenantId);
  }

  async function handleToggleTenant(tenant) {
    setMessage("");
    await updateTenantAppAccess(tenant.id, !tenant.appAccessEnabled);
    setMessage("App hozzáférés frissítve.");
    await load(tenant.id);
  }

  function openImpersonation(tenant) {
    setMessage("");
    setImpersonationTarget(tenant);
    setImpersonationReason("");
  }

  async function handleStartImpersonation(e) {
    e.preventDefault();
    if (!impersonationTarget?.id) return;
    const reason = impersonationReason.trim();
    if (!reason) {
      setMessage("Support ok megadása kötelező.");
      return;
    }

    try {
      const data = await startTenantImpersonation(impersonationTarget.id, {
        reason,
      });
      setImpersonatedSession(data);
      navigate("/dashboard");
    } catch (err) {
      setMessage(
        err?.response?.data?.message || err.message || "Belépési hiba.",
      );
    }
  }

  async function handleInspectorTenantToggle() {
    if (!inspector?.tenant) return;
    await updateTenantAppAccess(
      inspector.tenant.id,
      !inspector.tenant.appAccessEnabled,
    );
    setMessage("Tenant app hozzáférés frissítve.");
    await load(inspector.tenant.id);
  }

  async function handleInspectorUserUpdate(userId, payload) {
    if (!selectedTenantId) return;
    await updateTenantInspectorUser(selectedTenantId, userId, payload);
    setMessage("Felhasználó frissítve.");
    await loadInspector(selectedTenantId);
  }

  async function handleActivityFilterChange(nextFilters) {
    setActivityFilters(nextFilters);
    if (selectedTenantId)
      await loadActivityBundle(selectedTenantId, nextFilters);
  }

  async function handleUsageDaysChange(days) {
    const nextDays = Number(days);
    setUsageDays(nextDays);
    if (selectedTenantId) await loadUsage(selectedTenantId, nextDays);
  }

  async function handleExportActivity() {
    if (!selectedTenantId) return;
    const blob = await exportTenantActivityCsv(
      selectedTenantId,
      cleanFilters(activityFilters),
    );
    downloadBlob(blob, `tenant-activity-${selectedTenantId}.csv`);
  }

  async function handleAuditFilterChange(nextFilters) {
    setAuditFilters(nextFilters);
    await loadAudit(nextFilters);
  }

  async function handleAppVersionSubmit(e) {
    e.preventDefault();
    setMessage("");

    const payload = {
      ...appVersionForm,
      minIosBuildNumber: Number(appVersionForm.minIosBuildNumber),
      latestIosBuildNumber: Number(appVersionForm.latestIosBuildNumber),
      minAndroidVersionCode: Number(appVersionForm.minAndroidVersionCode),
      latestAndroidVersionCode: Number(appVersionForm.latestAndroidVersionCode),
    };

    const updated = await updateAppVersionPolicy(payload);
    setAppVersionPolicy(updated);
    setAppVersionForm(toAppVersionForm(updated));
    setMessage("Verzioszabaly frissitve.");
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
      setMessage("Kontent frissítve.");
    } else {
      await createContentItem(payload);
      setMessage("Kontent létrehozva.");
    }

    setContentForm(emptyContentForm);
    await loadContent();
  }

  async function handleSubmitContentTopic(e) {
    e.preventDefault();
    const payload = {
      name: contentTopicForm.name,
      slug: contentTopicForm.slug || undefined,
      description: contentTopicForm.description || null,
      isActive: contentTopicForm.isActive,
    };

    if (contentTopicForm.id) {
      await updateContentTopic(contentTopicForm.id, payload);
      setMessage("Témakör frissítve.");
    } else {
      await createContentTopic(payload);
      setMessage("Témakör létrehozva.");
    }

    setContentTopicForm(emptyContentTopicForm);
    await loadContent();
  }

  function handleEditContentTopic(topic) {
    setContentTopicForm({
      id: topic.id,
      name: topic.name ?? "",
      slug: topic.slug ?? "",
      description: topic.description ?? "",
      isActive: topic.isActive !== false,
    });
  }

  async function handleArchiveContentTopic(id) {
    await archiveContentTopic(id);
    setMessage("Témakör archiválva.");
    setContentTopicForm(emptyContentTopicForm);
    await loadContent();
  }

  function handleEditContent(item) {
    setContentForm({
      id: item.id,
      surfaceKey: item.surface?.key ?? "leadership_self",
      title: item.title,
      description: item.description,
      type: item.type,
      duration: item.duration,
      url: item.url,
      source: item.source,
      thumbnail: item.thumbnail ?? "",
      topicId: item.topicId ?? "",
      topicName: item.topic?.name ?? "",
      topicSlug: item.topic?.slug ?? "",
      status: item.status,
      language: item.language,
      sortOrder: item.sortOrder,
    });
  }

  async function handleArchiveContent(id) {
    await archiveContentItem(id);
    setMessage("Kontent archiválva.");
    await loadContent();
  }

  async function handleDeleteContent(id) {
    await deleteContentItem(id);
    setMessage("Kontent archiválva.");
    await loadContent();
  }

  async function handlePreviewPush() {
    setPreview(await previewPlatformPush(filters));
  }

  async function handleCheckRedis() {
    setRedisChecking(true);
    try {
      setRedisHealth(await getRedisHealth());
    } catch (err) {
      setRedisHealth({
        ok: false,
        error: {
          message:
            err?.response?.data?.message ||
            err?.message ||
            "Redis ellenőrzés sikertelen.",
        },
      });
    } finally {
      setRedisChecking(false);
    }
  }

  async function handleBullmqTest() {
    setBullmqTesting(true);
    try {
      const result = await triggerBullmqTest({ delayMs: 5000 });
      setBullmqTest({ ...result, status: result.job });

      window.setTimeout(async () => {
        try {
          const status = await getBullmqTestStatus(result.job.id);
          setBullmqTest((prev) =>
            prev?.job?.id === result.job.id ? { ...prev, status } : prev,
          );
        } catch (err) {
          setBullmqTest((prev) =>
            prev?.job?.id === result.job.id
              ? {
                  ...prev,
                  statusError:
                    err?.response?.data?.message ||
                    err?.message ||
                    "BullMQ státusz lekérése sikertelen.",
                }
              : prev,
          );
        }
      }, 7000);
    } catch (err) {
      setBullmqTest({
        error:
          err?.response?.data?.message ||
          err?.message ||
          "BullMQ teszt indítása sikertelen.",
      });
    } finally {
      setBullmqTesting(false);
    }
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

  async function reloadDailyQuestionCampaigns() {
    setDailyQuestionCampaignData(await getDailyQuestionCampaigns());
  }

  async function handleCampaignScheduleDayChange(scheduleId, campaignDay) {
    await updateDailyQuestionCampaignSchedule(scheduleId, {
      campaignDay: Number(campaignDay),
    });
    setMessage("Kérdőív ütemezés frissítve.");
    await reloadDailyQuestionCampaigns();
  }

  async function handleCampaignScheduleToggle(schedule) {
    await updateDailyQuestionCampaignSchedule(schedule.id, {
      isActive: !schedule.isActive,
    });
    setMessage("Kérdőív ütemezés státusza frissítve.");
    await reloadDailyQuestionCampaigns();
  }

  async function handleStartDailyQuestionCampaign(campaignKey) {
    const tenantId = campaignTenantSelection[campaignKey];
    if (!tenantId) {
      setMessage("Tenant kiválasztása kötelező.");
      return;
    }

    const result = await startDailyQuestionCampaign(campaignKey, { tenantId });
    setMessage(
      `Kampány elindítva. ${result.dispatched ?? 0} kérdéscsomag kiküldve, ${result.recipients ?? 0} címzettel.`,
    );
    await reloadDailyQuestionCampaigns();
    if (selectedTenantId === tenantId) await loadInspector(tenantId);
  }

  async function handleSendTestEmail(e) {
    e.preventDefault();
    setMessage("");
    setTestEmailSending(true);
    try {
      await sendSuperAdminTestEmail(testEmail);
      setMessage("Teszt email elküldve.");
    } catch (err) {
      setMessage(
        err?.response?.data?.message ||
          err.message ||
          "Teszt email küldése sikertelen.",
      );
    } finally {
      setTestEmailSending(false);
    }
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
        <button className="ghost-button" onClick={logout}>
          Kilépés
        </button>
      </aside>

      <section className="super-admin-shell">
        <header className="super-admin-header">
          <div>
            <h1>Superadmin</h1>
            <p>{user?.name} · platform szintű kezelés</p>
          </div>
          <button className="ghost-button" onClick={logout}>
            Kilépés
          </button>
        </header>

        {message ? <div className="form-success">{message}</div> : null}
        {loading ? <div className="page-state">Betöltés...</div> : null}

        <section className="super-grid">
          {view === "dashboard" ? (
            <SuperAdminDashboard data={dashboard} />
          ) : null}

          {view === "audit" ? (
            <AuditPage
              rows={auditRows}
              tenants={tenants}
              filters={auditFilters}
              onFilterChange={handleAuditFilterChange}
            />
          ) : null}

          {view === "content" ? (
            <ContentManager
              items={contentItems}
              topics={contentTopics}
              surfaces={contentSurfaces}
              form={contentForm}
              setForm={setContentForm}
              topicForm={contentTopicForm}
              setTopicForm={setContentTopicForm}
              filter={contentFilter}
              onFilterChange={handleContentFilterChange}
              onSubmit={handleSubmitContent}
              onTopicSubmit={handleSubmitContentTopic}
              onTopicEdit={handleEditContentTopic}
              onTopicArchive={handleArchiveContentTopic}
              onEdit={handleEditContent}
              onArchive={handleArchiveContent}
              onDelete={handleDeleteContent}
            />
          ) : null}

          {view === "versions" ? (
            <AppVersionPanel
              policy={appVersionPolicy}
              form={appVersionForm}
              setForm={setAppVersionForm}
              onSubmit={handleAppVersionSubmit}
            />
          ) : null}

          {view === "inspector" ? (
            <div className="dashboard-section">
              <div className="page-header">
                <div>
                  <h1>Tenant ellenőrzés</h1>
                  <p>
                    Tenant szintű áttekintés, felhasználói státuszok és friss
                    aktivitások ellenőrzése.
                  </p>
                </div>
                <div className="inspector-actions">
                  <select
                    value={selectedTenantId}
                    onChange={(e) => handleTenantSelect(e.target.value)}
                  >
                    <option value="">Tenant választása</option>
                    {tenants.map((tenant) => (
                      <option key={tenant.id} value={tenant.id}>
                        {tenant.name}
                      </option>
                    ))}
                  </select>
                  <button
                    className="secondary-button"
                    onClick={() =>
                      selectedTenantId && loadInspector(selectedTenantId)
                    }
                    disabled={!selectedTenantId || inspectorLoading}
                  >
                    Frissítés
                  </button>
                  <button
                    className="primary-button"
                    onClick={() =>
                      inspector?.tenant && openImpersonation(inspector.tenant)
                    }
                    disabled={!inspector?.tenant}
                  >
                    Belépés tenantba
                  </button>
                </div>
              </div>

              {inspectorLoading ? (
                <div className="page-state">Ellenőrző nézet betöltése...</div>
              ) : null}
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
                <div className="page-state">
                  Válassz tenantot az inspector megnyitásához.
                </div>
              ) : null}
            </div>
          ) : null}

          {view === "tenants" ? (
            <div className="dashboard-section">
              <div className="page-header">
                <div>
                  <h1>Tenantok</h1>
                  <p>Létrehozás és app hozzáférés kézi kapcsolása.</p>
                </div>
              </div>

              <div className="activity-filter-card">
                <input
                  value={tenantSearch}
                  onChange={(e) => setTenantSearch(e.target.value)}
                  placeholder="Keresés név vagy slug alapján"
                />
                <select
                  value={tenantStatusFilter}
                  onChange={(e) => setTenantStatusFilter(e.target.value)}
                >
                  <option value="">Minden tenant</option>
                  <option value="active">Aktív app</option>
                  <option value="disabled">Letiltott app</option>
                  <option value="problem">Problémás</option>
                </select>
                <select
                  value={tenantSort}
                  onChange={(e) => setTenantSort(e.target.value)}
                >
                  <option value="createdAt">Legújabb</option>
                  <option value="name">Név</option>
                  <option value="lastApp">Utolsó app aktivitás</option>
                  <option value="usage">Mai app idő</option>
                </select>
              </div>

              <form className="modal-form" onSubmit={handleCreateTenant}>
                <div className="form-grid two">
                  <label>
                    Tenant név
                    <input
                      value={tenantForm.tenantName}
                      onChange={(e) =>
                        setTenantForm((p) => ({
                          ...p,
                          tenantName: e.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Slug
                    <input
                      value={tenantForm.slug}
                      onChange={(e) =>
                        setTenantForm((p) => ({ ...p, slug: e.target.value }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Admin neve
                    <input
                      value={tenantForm.adminName}
                      onChange={(e) =>
                        setTenantForm((p) => ({
                          ...p,
                          adminName: e.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Admin email
                    <input
                      type="email"
                      value={tenantForm.adminEmail}
                      onChange={(e) =>
                        setTenantForm((p) => ({
                          ...p,
                          adminEmail: e.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Admin jelszó
                    <input
                      type="password"
                      value={tenantForm.adminPassword}
                      onChange={(e) =>
                        setTenantForm((p) => ({
                          ...p,
                          adminPassword: e.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                </div>
                <button className="primary-button">Tenant létrehozása</button>
              </form>

              <div className="table-card">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Név</th>
                      <th>Slug</th>
                      <th>Felhasználók</th>
                      <th>App</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTenants.map((tenant) => (
                      <tr key={tenant.id}>
                        <td>
                          <strong>{tenant.name}</strong>
                        </td>
                        <td>{tenant.slug}</td>
                        <td>{tenant._count?.users ?? 0}</td>
                        <td>
                          <small>
                            Admin login:{" "}
                            {formatDate(tenant.health?.lastAdminLoginAt)}
                            <br />
                            App: {formatDate(tenant.health?.lastAppActivityAt)}
                            <br />
                            Eszköz: {tenant.health?.activeDevices ?? 0} · ma:{" "}
                            {formatDuration(
                              tenant.health?.todayUsageSeconds ?? 0,
                            )}
                            <br />
                            Függő: {tenant.health?.pendingDispatches ?? 0} ·
                            sikertelen push:{" "}
                            {tenant.health?.failedNotificationJobs ?? 0}
                          </small>
                        </td>
                        <td>
                          <span
                            className={`status-pill ${tenant.appAccessEnabled ? "active" : "inactive"}`}
                          >
                            {tenant.appAccessEnabled ? "aktív" : "letiltva"}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              className="table-action-button"
                              onClick={() => {
                                handleTenantSelect(tenant.id);
                                navigate("/super-admin/inspector");
                              }}
                            >
                              Ellenőrzés
                            </button>
                            <button
                              className="table-action-button"
                              onClick={() => openImpersonation(tenant)}
                            >
                              Belépés
                            </button>
                            <button
                              className="table-action-button"
                              onClick={() => handleToggleTenant(tenant)}
                            >
                              {tenant.appAccessEnabled
                                ? "App tiltása"
                                : "App engedélyezése"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!filteredTenants.length ? (
                      <tr>
                        <td className="empty-table" colSpan="6">
                          Nincs talalat.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          {view === "campaigns" ? (
            <div className="dashboard-section">
              <h1>Kampányok</h1>
              <div className="table-card">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Kampány</th>
                      <th>Tenant</th>
                      <th>Téma</th>
                      <th>Kérdés</th>
                      <th>Kitöltés</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.map((campaign) => (
                      <tr key={campaign.id}>
                        <td>
                          <strong>{campaign.name}</strong>
                          <small>{campaign.campaignKey}</small>
                        </td>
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

          {view === "daily-question-campaigns" ? (
            <DailyQuestionCampaignsPanel
              data={dailyQuestionCampaignData}
              tenantSelection={campaignTenantSelection}
              setTenantSelection={setCampaignTenantSelection}
              onDayChange={handleCampaignScheduleDayChange}
              onScheduleToggle={handleCampaignScheduleToggle}
              onStartCampaign={handleStartDailyQuestionCampaign}
            />
          ) : null}

          {view === "push" ? (
            <div className="dashboard-section">
              <h1>Push küldés</h1>
              <RedisHealthPanel
                health={redisHealth}
                checking={redisChecking}
                bullmqTest={bullmqTest}
                bullmqTesting={bullmqTesting}
                onCheck={handleCheckRedis}
                onBullmqTest={handleBullmqTest}
              />
              <form className="modal-form" onSubmit={handleSendPush}>
                <label>
                  Cím
                  <input
                    value={push.title}
                    onChange={(e) =>
                      setPush((p) => ({ ...p, title: e.target.value }))
                    }
                    required
                  />
                </label>
                <label>
                  Szöveg
                  <textarea
                    value={push.body}
                    onChange={(e) =>
                      setPush((p) => ({ ...p, body: e.target.value }))
                    }
                    required
                  />
                </label>
                <div className="form-grid three">
                  <label>
                    Tenant
                    <select
                      value={push.tenantId}
                      onChange={(e) =>
                        setPush((p) => ({ ...p, tenantId: e.target.value }))
                      }
                    >
                      <option value="">Összes</option>
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Pozíció
                    <select
                      value={push.positionId}
                      onChange={(e) =>
                        setPush((p) => ({ ...p, positionId: e.target.value }))
                      }
                    >
                      <option value="">Mind</option>
                      {positionOptions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {p.tenantName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Szerepkör
                    <select
                      value={push.role}
                      onChange={(e) =>
                        setPush((p) => ({ ...p, role: e.target.value }))
                      }
                    >
                      <option value="">Mind</option>
                      <option value="USER">USER</option>
                      <option value="LEADER">LEADER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </label>
                  <label>
                    Vezető
                    <select
                      value={push.isLeader}
                      onChange={(e) =>
                        setPush((p) => ({ ...p, isLeader: e.target.value }))
                      }
                    >
                      <option value="">Mind</option>
                      <option value="true">Igen</option>
                      <option value="false">Nem</option>
                    </select>
                  </label>
                  <label>
                    App státusz
                    <select
                      value={push.appAccessEnabled}
                      onChange={(e) =>
                        setPush((p) => ({
                          ...p,
                          appAccessEnabled: e.target.value,
                        }))
                      }
                    >
                      <option value="">Mind</option>
                      <option value="true">Aktív tenant</option>
                      <option value="false">Tiltott tenant</option>
                    </select>
                  </label>
                  <label>
                    Függő kérdés
                    <select
                      value={push.pendingDailyQuestion}
                      onChange={(e) =>
                        setPush((p) => ({
                          ...p,
                          pendingDailyQuestion: e.target.value,
                        }))
                      }
                    >
                      <option value="">Mind</option>
                      <option value="true">Van függő</option>
                      <option value="false">Nincs függő</option>
                    </select>
                  </label>
                  <label>
                    Kampány
                    <select
                      value={push.campaignKey}
                      onChange={(e) =>
                        setPush((p) => ({ ...p, campaignKey: e.target.value }))
                      }
                    >
                      <option value="">Mind</option>
                      {campaigns.map((c) => (
                        <option key={c.id} value={c.campaignKey}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="toggle-row">
                  Csak regisztrált eszközzel rendelkező felhasználók
                  <input
                    type="checkbox"
                    checked={push.hasDevice}
                    onChange={(e) =>
                      setPush((p) => ({ ...p, hasDevice: e.target.checked }))
                    }
                  />
                </label>
                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={handlePreviewPush}
                  >
                    Célcsoport előnézet
                  </button>
                  <button className="primary-button">Push küldése</button>
                </div>
                {preview ? (
                  <div className="page-state">
                    Célzott felhasználók: {preview.count}
                  </div>
                ) : null}
              </form>
            </div>
          ) : null}

          {view === "email" ? (
            <div className="dashboard-section">
              <div className="page-header">
                <div>
                  <h1>Email teszt</h1>
                  <p>
                    SMTP kapcsolat, feladó és HTML sablon gyors ellenőrzése.
                  </p>
                </div>
              </div>

              <form className="modal-form" onSubmit={handleSendTestEmail}>
                <div className="form-grid two">
                  <label>
                    Címzett email
                    <input
                      type="email"
                      value={testEmail.email}
                      onChange={(e) =>
                        setTestEmail((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }))
                      }
                      required
                    />
                  </label>
                  <label>
                    Címzett neve
                    <input
                      value={testEmail.name}
                      onChange={(e) =>
                        setTestEmail((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="Teszt felhasználó"
                    />
                  </label>
                </div>
                <div className="modal-actions">
                  <button
                    className="primary-button"
                    disabled={testEmailSending}
                  >
                    {testEmailSending ? "Küldés..." : "Teszt email küldése"}
                  </button>
                </div>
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
                <h2>Belépés tenantba</h2>
                <p>{impersonationTarget.name} admin felületének megnyitása.</p>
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
                  Mégse
                </button>
                <button className="primary-button">Belépés</button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </main>
  );
}

function RedisHealthPanel({
  health,
  checking,
  bullmqTest,
  bullmqTesting,
  onCheck,
  onBullmqTest,
}) {
  const connection = health?.connection;
  const statusClass = health?.ok ? "active" : health ? "inactive" : "warning";
  const statusText = health?.ok ? "PONG" : health ? "Hiba" : "Nincs ellenőrizve";
  const bullmqStatus = bullmqTest?.status?.status;
  const bullmqStatusClass =
    bullmqStatus === "sent"
      ? "active"
      : bullmqStatus === "failed"
        ? "inactive"
        : bullmqStatus
          ? "warning"
          : "warning";

  return (
    <section className="redis-health-panel">
      <div className="redis-health-header">
        <div>
          <h2>Redis / BullMQ kapcsolat</h2>
          <p>
            Az ütemezett háttérmunkákhoz és queue feldolgozáshoz használt Redis
            kapcsolat gyors ellenőrzése.
          </p>
        </div>
        <button
          type="button"
          className="secondary-button"
          onClick={onCheck}
          disabled={checking}
        >
          {checking ? "Ellenőrzés..." : "Redis teszt"}
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={onBullmqTest}
          disabled={bullmqTesting || !health?.ok}
        >
          {bullmqTesting ? "Ütemezés..." : "BullMQ ütemezés teszt"}
        </button>
      </div>

      <div className="redis-health-grid">
        <div>
          <span>Állapot</span>
          <strong>
            <span className={`status-pill ${statusClass}`}>{statusText}</span>
          </strong>
        </div>
        <div>
          <span>Forrás</span>
          <strong>{connection?.source ?? "-"}</strong>
        </div>
        <div>
          <span>Host</span>
          <strong>{connection?.host ?? "-"}</strong>
        </div>
        <div>
          <span>Port</span>
          <strong>{connection?.port ?? "-"}</strong>
        </div>
        <div>
          <span>Family</span>
          <strong>{connection?.family ?? "-"}</strong>
        </div>
        <div>
          <span>TLS</span>
          <strong>{connection ? (connection.tls ? "igen" : "nem") : "-"}</strong>
        </div>
        <div>
          <span>Idő</span>
          <strong>{health?.durationMs ? `${health.durationMs} ms` : "-"}</strong>
        </div>
      </div>

      {health?.error ? (
        <div className="form-error redis-health-error">
          {health.error.code ? `${health.error.code}: ` : ""}
          {health.error.message}
        </div>
      ) : null}

      {bullmqTest ? (
        <div className="bullmq-test-result">
          <div>
            <span>BullMQ teszt</span>
            <strong>
              {bullmqTest.error ? (
                <span className="status-pill inactive">Hiba</span>
              ) : (
                <span className={`status-pill ${bullmqStatusClass}`}>
                  {bullmqStatus ?? "ütemezve"}
                </span>
              )}
            </strong>
          </div>
          <div>
            <span>Job ID</span>
            <strong>{bullmqTest.job?.id ?? "-"}</strong>
          </div>
          <div>
            <span>Tenant</span>
            <strong>{bullmqTest.tenant?.name ?? "-"}</strong>
          </div>
          <div>
            <span>Feldolgozva</span>
            <strong>{formatDate(bullmqTest.status?.processedAt)}</strong>
          </div>
          {bullmqTest.error || bullmqTest.statusError || bullmqTest.status?.errorMessage ? (
            <div className="form-error redis-health-error">
              {bullmqTest.error ||
                bullmqTest.statusError ||
                bullmqTest.status?.errorMessage}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function AppVersionPanel({ policy, form, setForm, onSubmit }) {
  if (!form) {
    return <div className="page-state">Verzioszabaly betoltese...</div>;
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <div className="dashboard-section">
      <div className="page-header">
        <div>
          <h1>App verziok</h1>
          <p>
            Minimum kliensverziok es store linkek. Ha a telefonon futó kliens
            ez alatt van, az app nem engedi tovabb a felhasznalot.
          </p>
        </div>
      </div>

      <div className="inspector-stat-grid compact">
        <StatCard
          label="iOS minimum"
          value={`${policy?.minIosVersion ?? "-"} (${policy?.minIosBuildNumber ?? "-"})`}
          detail={`latest: ${policy?.latestIosVersion ?? "-"} (${policy?.latestIosBuildNumber ?? "-"})`}
        />
        <StatCard
          label="Android minimum"
          value={`${policy?.minAndroidVersion ?? "-"} (${policy?.minAndroidVersionCode ?? "-"})`}
          detail={`latest: ${policy?.latestAndroidVersion ?? "-"} (${policy?.latestAndroidVersionCode ?? "-"})`}
        />
        <StatCard
          label="Backend"
          value={policy?.backendVersion ?? "-"}
          detail={`frissitve: ${formatDate(policy?.updatedAt)}`}
        />
      </div>

      <form className="modal-form" onSubmit={onSubmit}>
        <div className="form-grid three">
          <label>
            iOS minimum verzio
            <input
              value={form.minIosVersion}
              onChange={(e) => updateField("minIosVersion", e.target.value)}
              required
            />
          </label>
          <label>
            iOS minimum build
            <input
              type="number"
              min="1"
              value={form.minIosBuildNumber}
              onChange={(e) =>
                updateField("minIosBuildNumber", e.target.value)
              }
              required
            />
          </label>
          <label>
            iOS latest verzio
            <input
              value={form.latestIosVersion}
              onChange={(e) => updateField("latestIosVersion", e.target.value)}
              required
            />
          </label>
          <label>
            iOS latest build
            <input
              type="number"
              min="1"
              value={form.latestIosBuildNumber}
              onChange={(e) =>
                updateField("latestIosBuildNumber", e.target.value)
              }
              required
            />
          </label>
          <label>
            Android minimum verzio
            <input
              value={form.minAndroidVersion}
              onChange={(e) =>
                updateField("minAndroidVersion", e.target.value)
              }
              required
            />
          </label>
          <label>
            Android minimum code
            <input
              type="number"
              min="1"
              value={form.minAndroidVersionCode}
              onChange={(e) =>
                updateField("minAndroidVersionCode", e.target.value)
              }
              required
            />
          </label>
          <label>
            Android latest verzio
            <input
              value={form.latestAndroidVersion}
              onChange={(e) =>
                updateField("latestAndroidVersion", e.target.value)
              }
              required
            />
          </label>
          <label>
            Android latest code
            <input
              type="number"
              min="1"
              value={form.latestAndroidVersionCode}
              onChange={(e) =>
                updateField("latestAndroidVersionCode", e.target.value)
              }
              required
            />
          </label>
          <label>
            Backend verzio
            <input
              value={form.backendVersion}
              onChange={(e) => updateField("backendVersion", e.target.value)}
              required
            />
          </label>
        </div>

        <label>
          iOS App Store URL
          <input
            value={form.iosStoreUrl}
            onChange={(e) => updateField("iosStoreUrl", e.target.value)}
            required
          />
        </label>
        <label>
          Android Play URL
          <input
            value={form.androidStoreUrl}
            onChange={(e) => updateField("androidStoreUrl", e.target.value)}
            required
          />
        </label>
        <label>
          Kotelezo frissitesi uzenet
          <textarea
            value={form.forceUpdateMessage}
            onChange={(e) =>
              updateField("forceUpdateMessage", e.target.value)
            }
            required
          />
        </label>

        <button className="primary-button">Verzioszabaly mentese</button>
      </form>
    </div>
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
        <StatCard
          label="Tenantok"
          value={stats.tenants ?? 0}
          detail="összes tenant"
        />
        <StatCard
          label="Aktív userek"
          value={stats.activeUsers ?? 0}
          detail="nem törölt user"
        />
        <StatCard
          label="Ma aktív app userek"
          value={stats.todayActiveAppUsers ?? 0}
          detail="utolsó 24 óra"
        />
        <StatCard
          label="Mai app idő"
          value={formatDuration(stats.todayUsageSeconds ?? 0)}
          detail="összes tenant"
        />
      </div>
      <div className="inspector-two-column">
        <div className="inspector-list">
          <h3>Utolsó tenant belépések</h3>
          {(data?.recentImpersonations ?? []).map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <strong>{item.tenant?.name ?? "-"}</strong>
              <span>
                {formatDate(item.createdAt)} · {item.user?.email ?? ""}
              </span>
              <p>{item.metadata?.reason ?? "-"}</p>
            </div>
          ))}
          {!(data?.recentImpersonations ?? []).length ? (
            <div className="page-state">Nincs belépés.</div>
          ) : null}
        </div>
        <div className="inspector-list">
          <h3>Kritikus jelzések</h3>
          {(data?.criticalAlerts ?? []).map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <strong>{item.title}</strong>
              <span>
                {item.tenant?.name ?? "-"} · {formatDate(item.createdAt)}
              </span>
              <p>{item.detail}</p>
            </div>
          ))}
          {!(data?.criticalAlerts ?? []).length ? (
            <div className="page-state">Nincs kritikus jelzés.</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function DailyQuestionCampaignsPanel({
  data,
  tenantSelection,
  setTenantSelection,
  onDayChange,
  onScheduleToggle,
  onStartCampaign,
}) {
  const campaigns = data?.campaigns ?? [];
  const tenants = data?.tenants ?? [];

  return (
    <div className="dashboard-section">
      <div className="page-header">
        <div>
          <h1>Kérdőív kampányok</h1>
          <p>
            Meglévő napi kérdőív kampányok, kampánynap szerinti ütemezés és
            tenantonkénti indítás.
          </p>
        </div>
      </div>

      {campaigns.map((campaign) => {
        const activeRuns = (campaign.runs ?? []).filter(
          (run) => run.status === "active",
        );

        return (
          <section className="inspector-panel" key={campaign.campaignKey}>
            <div className="inspector-tenant-header">
              <div>
                <h2>{campaign.name}</h2>
                <p>
                  {campaign.campaignKey} · {campaign.questionCount} kérdés ·{" "}
                  {campaign.maxDay} nap
                </p>
              </div>
              <div className="table-actions">
                <select
                  className="inline-select"
                  value={tenantSelection[campaign.campaignKey] ?? ""}
                  onChange={(e) =>
                    setTenantSelection((prev) => ({
                      ...prev,
                      [campaign.campaignKey]: e.target.value,
                    }))
                  }
                >
                  <option value="">Tenant választása</option>
                  {tenants.map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>
                      {tenant.name}
                    </option>
                  ))}
                </select>
                <button
                  className="primary-button"
                  onClick={() => onStartCampaign(campaign.campaignKey)}
                >
                  Kampány indítása
                </button>
              </div>
            </div>

            {activeRuns.length ? (
              <div className="alert-grid">
                {activeRuns.map((run) => (
                  <div className="alert-card ok" key={run.id}>
                    <strong>{run.tenant?.name}</strong>
                    <span>{run.lastProcessedDay ?? 0}. nap</span>
                    <small>Indítva: {formatDate(run.startedAt)}</small>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="table-card">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Nap</th>
                    <th>Kérdés</th>
                    <th>Témakör</th>
                    <th>Célzás</th>
                    <th>Státusz</th>
                    <th>Művelet</th>
                  </tr>
                </thead>
                <tbody>
                  {(campaign.schedules ?? []).map((schedule) => (
                    <tr key={schedule.id}>
                      <td>
                        <input
                          className="inline-number"
                          type="number"
                          min="1"
                          value={schedule.campaignDay ?? 1}
                          onChange={(e) =>
                            onDayChange(schedule.id, e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <strong>{schedule.question?.question}</strong>
                        <small>{schedule.name || schedule.campaignKey}</small>
                      </td>
                      <td>
                        {schedule.question?.topicRef?.name ??
                          schedule.question?.topic}
                      </td>
                      <td>{schedule.audienceType}</td>
                      <td>
                        <span
                          className={`status-pill ${
                            schedule.isActive ? "active" : "inactive"
                          }`}
                        >
                          {schedule.isActive ? "aktív" : "inaktív"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="table-action-button"
                          onClick={() => onScheduleToggle(schedule)}
                        >
                          {schedule.isActive ? "Kikapcsolás" : "Bekapcsolás"}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!campaign.schedules?.length ? (
                    <tr>
                      <td className="empty-table" colSpan="6">
                        Nincs kérdés ebben a kampányban.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      {!campaigns.length ? (
        <div className="page-state">Nincs napi kérdőív kampány.</div>
      ) : null}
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
          <p>Platform- és tenant szintű admin műveletek visszakeresése.</p>
        </div>
      </div>
      <div className="activity-filter-card">
        <select
          value={filters.tenantId}
          onChange={(e) => updateFilter("tenantId", e.target.value)}
        >
          <option value="">Minden tenant</option>
          {tenants.map((tenant) => (
            <option key={tenant.id} value={tenant.id}>
              {tenant.name}
            </option>
          ))}
        </select>
        <select
          value={filters.category}
          onChange={(e) => updateFilter("category", e.target.value)}
        >
          <option value="">Minden kategoria</option>
          <option value="AUDIT">AUDIT</option>
          <option value="APP">APP</option>
          <option value="SYSTEM">SYSTEM</option>
        </select>
        <input
          value={filters.event}
          onChange={(e) => updateFilter("event", e.target.value)}
          placeholder="Esemény keresése"
        />
      </div>
      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Idő</th>
              <th>Tenant</th>
              <th>Esemény</th>
              <th>Actor/User</th>
              <th>Részlet</th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).map((item) => (
              <tr key={item.id}>
                <td>{formatDate(item.createdAt)}</td>
                <td>{item.tenant?.name ?? "-"}</td>
                <td>
                  <strong>{item.event}</strong>
                  <small>
                    {item.category} · {item.source}
                  </small>
                </td>
                <td>{item.user?.email ?? item.metadata?.actor?.id ?? "-"}</td>
                <td>
                  <small>
                    {item.entityType ?? "-"} {item.entityId ?? ""}
                  </small>
                </td>
              </tr>
            ))}
            {!(rows ?? []).length ? (
              <tr>
                <td className="empty-table" colSpan="5">
                  Nincs audit adat.
                </td>
              </tr>
            ) : null}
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
  topicForm,
  setTopicForm,
  filter,
  onFilterChange,
  onSubmit,
  onTopicSubmit,
  onTopicEdit,
  onTopicArchive,
  onEdit,
  onArchive,
  onDelete,
}) {
  const [previewItem, setPreviewItem] = useState(null);

  function updateForm(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateTopicForm(key, value) {
    setTopicForm((prev) => ({ ...prev, [key]: value }));
  }

  const activeTopics = topics.filter((topic) => topic.isActive !== false);

  return (
    <div className="dashboard-section content-manager">
      <div className="page-header">
        <div>
          <h1>Tartalmak</h1>
          <p>
            Témakörök külön kezelése, meglévő tartalmak előnézete és archiválása.
          </p>
        </div>
      </div>

      <section className="content-admin-section">
        <div className="section-heading">
          <div>
            <h2>Témakörök</h2>
            <p>Új témakör külön mentéssel, meglévők szerkesztése és soft delete-je.</p>
          </div>
        </div>

        <form className="modal-form content-topic-form" onSubmit={onTopicSubmit}>
          <div className="form-grid three">
            <label>
              Témakör neve
              <input
                value={topicForm.name}
                onChange={(e) => updateTopicForm("name", e.target.value)}
                required
              />
            </label>
            <label>
              Slug
              <input
                value={topicForm.slug}
                onChange={(e) => updateTopicForm("slug", e.target.value)}
                placeholder="automatikus"
              />
            </label>
            <label>
              Állapot
              <select
                value={topicForm.isActive ? "active" : "archived"}
                onChange={(e) =>
                  updateTopicForm("isActive", e.target.value === "active")
                }
              >
                <option value="active">Aktív</option>
                <option value="archived">Archivált</option>
              </select>
            </label>
          </div>
          <label>
            Leírás
            <textarea
              value={topicForm.description}
              onChange={(e) => updateTopicForm("description", e.target.value)}
            />
          </label>
          <div className="modal-actions">
            {topicForm.id ? (
              <button
                type="button"
                className="secondary-button"
                onClick={() => setTopicForm(emptyContentTopicForm)}
              >
                Mégse
              </button>
            ) : null}
            <button className="primary-button">
              {topicForm.id ? "Témakör mentése" : "Témakör létrehozása"}
            </button>
          </div>
        </form>

        <div className="topic-list">
          {topics.map((topic) => (
            <div
              className={`topic-row ${topic.isActive === false ? "is-archived" : ""}`}
              key={topic.id}
            >
              <div>
                <strong>{topic.name}</strong>
                <small>
                  {topic.slug} · {topic._count?.items ?? 0} tartalom
                </small>
              </div>
              <span
                className={`status-pill ${topic.isActive === false ? "inactive" : "active"}`}
              >
                {topic.isActive === false ? "archivált" : "aktív"}
              </span>
              <div className="table-actions">
                <button
                  className="table-action-button"
                  onClick={() => onTopicEdit(topic)}
                >
                  Szerkesztés
                </button>
                <button
                  className="table-action-button danger"
                  onClick={() => onTopicArchive(topic.id)}
                  disabled={topic.isActive === false}
                >
                  Soft delete
                </button>
              </div>
            </div>
          ))}
          {!topics.length ? <div className="page-state">Nincs témakör.</div> : null}
        </div>
      </section>

      <section className="content-admin-section content-admin-section-disabled">
        <div className="section-heading">
          <div>
            <h2>Új tartalom</h2>
            <p>A tartalomfelvétel jelenleg inaktív, a meglévő tartalmak alább kezelhetők.</p>
          </div>
          <span className="status-pill inactive">inaktív</span>
        </div>

        <form className="modal-form content-form" onSubmit={onSubmit}>
          <div className="form-grid three">
            <label>
              Felület
              <select
                value={form.surfaceKey}
                onChange={(e) => updateForm("surfaceKey", e.target.value)}
                disabled={!form.id}
              >
                {surfaces.map((surface) => (
                  <option key={surface.id} value={surface.key}>
                    {surface.name}
                  </option>
                ))}
                {!surfaces.length ? (
                  <option value="leadership_self">Leadership Self</option>
                ) : null}
              </select>
            </label>
            <label>
              Típus
              <select
                value={form.type}
                onChange={(e) => updateForm("type", e.target.value)}
                disabled={!form.id}
              >
                <option value="video">Videó</option>
                <option value="article">Cikk</option>
              </select>
            </label>
            <label>
              Státusz
              <select
                value={form.status}
                onChange={(e) => updateForm("status", e.target.value)}
                disabled={!form.id}
              >
                <option value="published">Publikált</option>
                <option value="draft">Piszkozat</option>
                <option value="archived">Archivált</option>
              </select>
            </label>
            <label>
              Cím
              <input
                value={form.title}
                onChange={(e) => updateForm("title", e.target.value)}
                required
                disabled={!form.id}
              />
            </label>
            <label>
              Forrás
              <input
                value={form.source}
                onChange={(e) => updateForm("source", e.target.value)}
                required
                disabled={!form.id}
              />
            </label>
            <label>
              Idő percben
              <input
                type="number"
                min="1"
                value={form.duration}
                onChange={(e) => updateForm("duration", e.target.value)}
                required
                disabled={!form.id}
              />
            </label>
            <label>
              URL
              <input
                value={form.url}
                onChange={(e) => updateForm("url", e.target.value)}
                required
                disabled={!form.id}
              />
            </label>
            <label>
              Thumbnail URL
              <input
                value={form.thumbnail}
                onChange={(e) => updateForm("thumbnail", e.target.value)}
                disabled={!form.id}
              />
            </label>
            <label>
              Sorrend
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => updateForm("sortOrder", e.target.value)}
                disabled={!form.id}
              />
            </label>
            <label>
              Témakör
              <select
                value={form.topicId}
                onChange={(e) => updateForm("topicId", e.target.value)}
                disabled={!form.id}
              >
                <option value="">Témakör nélkül</option>
                {activeTopics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Leírás
            <textarea
              value={form.description}
              onChange={(e) => updateForm("description", e.target.value)}
              required
              disabled={!form.id}
            />
          </label>
          <div className="modal-actions">
            {form.id ? (
              <button
                type="button"
                className="secondary-button"
                onClick={() => setForm(emptyContentForm)}
              >
                Mégse
              </button>
            ) : null}
            <button className="primary-button" disabled={!form.id}>
              {form.id ? "Kontent mentése" : "Tartalomfelvétel inaktív"}
            </button>
          </div>
        </form>
      </section>

      <div className="table-card">
        <div className="content-list-toolbar">
          <div>
            <h2>Meglévő tartalmak</h2>
            <p>Listás áttekintés, előnézet, szerkesztés és soft delete.</p>
          </div>
          <div className="inspector-actions">
            <select
              value={filter.surfaceKey}
              onChange={(e) =>
                onFilterChange({ ...filter, surfaceKey: e.target.value })
              }
            >
              <option value="">Minden felület</option>
              {surfaces.map((surface) => (
                <option key={surface.id} value={surface.key}>
                  {surface.name}
                </option>
              ))}
            </select>
            <select
              value={filter.status}
              onChange={(e) =>
                onFilterChange({ ...filter, status: e.target.value })
              }
            >
              <option value="">Minden státusz</option>
              <option value="published">Publikált</option>
              <option value="draft">Piszkozat</option>
              <option value="archived">Archivált</option>
            </select>
            <select
              value={filter.type}
              onChange={(e) =>
                onFilterChange({ ...filter, type: e.target.value })
              }
            >
              <option value="">Minden típus</option>
              <option value="video">Videó</option>
              <option value="article">Cikk</option>
            </select>
          </div>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Cím</th>
              <th>Felület</th>
              <th>Témakör</th>
              <th>Típus</th>
              <th>Státusz</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.title}</strong>
                  <small>
                    {item.source} · {item.duration} perc
                  </small>
                </td>
                <td>{item.surface?.name}</td>
                <td>{item.topic?.name ?? "-"}</td>
                <td>{item.type}</td>
                <td>
                  <span
                    className={`status-pill ${item.status === "published" ? "active" : "inactive"}`}
                  >
                    {item.status}
                  </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      className="table-action-button"
                      onClick={() => setPreviewItem(item)}
                    >
                      Előnézet
                    </button>
                    <button
                      className="table-action-button"
                      onClick={() => onEdit(item)}
                    >
                      Szerkesztés
                    </button>
                    <button
                      className="table-action-button"
                      onClick={() => onArchive(item.id)}
                      disabled={item.status === "archived"}
                    >
                      Archív
                    </button>
                    <button
                      className="table-action-button danger"
                      onClick={() => onDelete(item.id)}
                      disabled={item.status === "archived"}
                    >
                      Soft delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!items.length ? (
              <tr>
                <td className="empty-table" colSpan="6">
                  Nincs kontent.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {previewItem ? (
        <div className="modal-backdrop" onClick={() => setPreviewItem(null)}>
          <div
            className="modal-card content-preview"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-heading">
              <div>
                <h2>{previewItem.title}</h2>
                <p>
                  {previewItem.source} · {previewItem.type} ·{" "}
                  {previewItem.duration} perc
                </p>
              </div>
              <button
                className="secondary-button"
                onClick={() => setPreviewItem(null)}
              >
                Bezárás
              </button>
            </div>
            {previewItem.thumbnail ? (
              <img
                className="content-preview-image"
                src={previewItem.thumbnail}
                alt=""
              />
            ) : null}
            <p>{previewItem.description}</p>
            <a href={previewItem.url} target="_blank" rel="noreferrer">
              {previewItem.url}
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LegacyContentManager({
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
          <h1>Tartalmak</h1>
          <p>
            Appos tartalmak manuális kezelése, jelenleg a saját vezetői fejlődés
            flowhoz.
          </p>
        </div>
        <div className="inspector-actions">
          <select
            value={filter.surfaceKey}
            onChange={(e) =>
              onFilterChange({ ...filter, surfaceKey: e.target.value })
            }
          >
            <option value="">Minden felulet</option>
            {surfaces.map((surface) => (
              <option key={surface.id} value={surface.key}>
                {surface.name}
              </option>
            ))}
          </select>
          <select
            value={filter.status}
            onChange={(e) =>
              onFilterChange({ ...filter, status: e.target.value })
            }
          >
            <option value="">Minden statusz</option>
            <option value="published">Publikált</option>
            <option value="draft">Piszkozat</option>
            <option value="archived">Archivált</option>
          </select>
          <select
            value={filter.type}
            onChange={(e) =>
              onFilterChange({ ...filter, type: e.target.value })
            }
          >
            <option value="">Minden tipus</option>
            <option value="video">Videó</option>
            <option value="article">Cikk</option>
          </select>
        </div>
      </div>

      <form className="modal-form content-form" onSubmit={onSubmit}>
        <div className="form-grid three">
          <label>
            Felület
            <select
              value={form.surfaceKey}
              onChange={(e) => updateForm("surfaceKey", e.target.value)}
            >
              {surfaces.map((surface) => (
                <option key={surface.id} value={surface.key}>
                  {surface.name}
                </option>
              ))}
              {!surfaces.length ? (
                <option value="leadership_self">Leadership Self</option>
              ) : null}
            </select>
          </label>
          <label>
            Típus
            <select
              value={form.type}
              onChange={(e) => updateForm("type", e.target.value)}
            >
              <option value="video">Videó</option>
              <option value="article">Cikk</option>
            </select>
          </label>
          <label>
            Statusz
            <select
              value={form.status}
              onChange={(e) => updateForm("status", e.target.value)}
            >
              <option value="published">Publikált</option>
              <option value="draft">Piszkozat</option>
              <option value="archived">Archivált</option>
            </select>
          </label>
          <label>
            Cím
            <input
              value={form.title}
              onChange={(e) => updateForm("title", e.target.value)}
              required
            />
          </label>
          <label>
            Forrás
            <input
              value={form.source}
              onChange={(e) => updateForm("source", e.target.value)}
              required
            />
          </label>
          <label>
            Idő percben
            <input
              type="number"
              min="1"
              value={form.duration}
              onChange={(e) => updateForm("duration", e.target.value)}
              required
            />
          </label>
          <label>
            URL
            <input
              value={form.url}
              onChange={(e) => updateForm("url", e.target.value)}
              required
            />
          </label>
          <label>
            Thumbnail URL
            <input
              value={form.thumbnail}
              onChange={(e) => updateForm("thumbnail", e.target.value)}
            />
          </label>
          <label>
            Sorrend
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) => updateForm("sortOrder", e.target.value)}
            />
          </label>
          <label>
            Meglévő témakör
            <select
              value={form.topicId}
              onChange={(e) => updateForm("topicId", e.target.value)}
            >
              <option value="">Új témakör lent</option>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Új témakör neve
            <input
              value={form.topicName}
              onChange={(e) => updateForm("topicName", e.target.value)}
              disabled={Boolean(form.topicId)}
            />
          </label>
          <label>
            Új témakör slug
            <input
              value={form.topicSlug}
              onChange={(e) => updateForm("topicSlug", e.target.value)}
              disabled={Boolean(form.topicId)}
            />
          </label>
        </div>
        <label>
          Leírás
          <textarea
            value={form.description}
            onChange={(e) => updateForm("description", e.target.value)}
            required
          />
        </label>
        <div className="modal-actions">
          {form.id ? (
            <button
              type="button"
              className="secondary-button"
              onClick={() => setForm(emptyContentForm)}
            >
              Mégse
            </button>
          ) : null}
          <button className="primary-button">
            {form.id ? "Kontent mentése" : "Kontent létrehozása"}
          </button>
        </div>
      </form>

      <div className="table-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Cím</th>
              <th>Felület</th>
              <th>Témakör</th>
              <th>Típus</th>
              <th>Státusz</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.title}</strong>
                  <small>
                    {item.source} · {item.duration} perc
                  </small>
                </td>
                <td>{item.surface?.name}</td>
                <td>{item.topic?.name ?? "-"}</td>
                <td>{item.type}</td>
                <td>
                  <span
                    className={`status-pill ${item.status === "published" ? "active" : "inactive"}`}
                  >
                    {item.status}
                  </span>
                </td>
                <td>
                  <div className="table-actions">
                    <button
                      className="table-action-button"
                      onClick={() => onEdit(item)}
                    >
                      Szerkesztés
                    </button>
                    <button
                      className="table-action-button"
                      onClick={() => onArchive(item.id)}
                    >
                      Archív
                    </button>
                    <button
                      className="table-action-button danger"
                      onClick={() => onDelete(item.id)}
                    >
                      Törlés
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!items.length ? (
              <tr>
                <td className="empty-table" colSpan="6">
                  Nincs kontent.
                </td>
              </tr>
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
          <p>
            {tenant.slug} · létrehozva: {formatDate(tenant.createdAt)}
          </p>
        </div>
        <div className="table-actions">
          <span
            className={`status-pill ${tenant.appAccessEnabled ? "active" : "inactive"}`}
          >
            {tenant.appAccessEnabled ? "app aktív" : "app tiltva"}
          </span>
          <button className="table-action-button" onClick={onTenantToggle}>
            {tenant.appAccessEnabled ? "App tiltása" : "App engedélyezése"}
          </button>
        </div>
      </div>

      <div className="inspector-stat-grid">
        <StatCard
          label="Aktív userek"
          value={overview.users.active}
          detail={`${overview.users.inactive} inaktív`}
        />
        <StatCard
          label="Adminok"
          value={overview.users.admins}
          detail={`${overview.users.leaders} vezető`}
        />
        <StatCard
          label="Eszközök"
          value={overview.devices}
          detail={`${overview.positions} pozíció`}
        />
        <StatCard
          label="Mai hangulat"
          value={overview.dailyMood.todayAnswers}
          detail={`30 nap átlag: ${overview.dailyMood.last30DaysAverage ?? "-"}`}
        />
        <StatCard
          label="Függő kérdés"
          value={overview.dailyQuestions.pendingAnswers}
          detail={`${overview.dailyQuestions.dispatches} kiküldés`}
        />
        <StatCard
          label="Kampányok"
          value={overview.dailyQuestions.campaigns}
          detail={`${overview.dailyQuestions.schedules} ütemezés`}
        />
      </div>

      <div className="inspector-tabs">
        {inspectorTabs.map((item) => (
          <button
            key={item.id}
            className={tab === item.id ? "active" : ""}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "users" ? (
        <UsersInspector
          users={users}
          positions={positions}
          userSearch={userSearch}
          setUserSearch={setUserSearch}
          onUserUpdate={onUserUpdate}
        />
      ) : null}

      {tab === "activity" ? (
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
      {tab === "usage" ? (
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

function UsersInspector({
  users,
  positions,
  userSearch,
  setUserSearch,
  onUserUpdate,
}) {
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
                  <strong>
                    {item.lastName} {item.firstName}
                  </strong>
                  <small>{item.email}</small>
                  {item.isDeleted ? (
                    <small className="danger-text">deaktivált</small>
                  ) : null}
                </td>
                <td>
                  <select
                    className="inline-select"
                    value={item.role}
                    onChange={(e) =>
                      onUserUpdate(item.id, { role: e.target.value })
                    }
                  >
                    <option value="USER">USER</option>
                    <option value="LEADER">LEADER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  <label className="inline-check">
                    <input
                      type="checkbox"
                      checked={item.isLeader}
                      onChange={(e) =>
                        onUserUpdate(item.id, { isLeader: e.target.checked })
                      }
                    />
                    Vezető
                  </label>
                </td>
                <td>
                  <select
                    className="inline-select"
                    value={item.positionId ?? ""}
                    onChange={(e) =>
                      onUserUpdate(item.id, {
                        positionId: e.target.value || null,
                      })
                    }
                  >
                    <option value="">Nincs pozíció</option>
                    {positions.map((position) => (
                      <option key={position.id} value={position.id}>
                        {position.name}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <strong>{item.profile?.nickname || "-"}</strong>
                  <small>
                    {item.profile?.onHoliday ? "szabadságon" : "elérhető"} ·{" "}
                    {item.profile?.dailyNotification
                      ? "daily push on"
                      : "daily push off"}
                  </small>
                </td>
                <td>
                  <strong>{item._count?.devices ?? 0} eszköz</strong>
                  <small>
                    {item._count?.moods ?? 0} mood · {item._count?.answers ?? 0}{" "}
                    válasz
                  </small>
                  <small>frissítve: {formatDate(item.updatedAt)}</small>
                </td>
                <td>
                  <button
                    className={`table-action-button ${item.isDeleted ? "" : "danger"}`}
                    onClick={() =>
                      onUserUpdate(item.id, { isDeleted: !item.isDeleted })
                    }
                  >
                    {item.isDeleted ? "Aktiválás" : "Deaktiválás"}
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 ? (
              <tr>
                <td className="empty-table" colSpan="6">
                  Nincs találat.
                </td>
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
        <h3>Aktivitási idővonal</h3>
        {(data.recentActivity ?? []).map((item) => (
          <div className="inspector-list-row" key={item.id}>
            <div>
              <strong>{item.event}</strong>
              <span>
                {formatDate(item.createdAt)} · {item.source}
                {item.user
                  ? ` · ${item.user.lastName} ${item.user.firstName}`
                  : ""}
              </span>
              <p>
                {item.entityType || "EVENT"}
                {item.entityId ? ` · ${item.entityId}` : ""}
              </p>
            </div>
          </div>
        ))}
        {(data.recentActivity ?? []).length === 0 ? (
          <div className="page-state">Nincs aktivitási adat.</div>
        ) : null}
      </div>

      <div className="inspector-two-column">
        <div className="inspector-list">
          <h3>Friss mood bejegyzések</h3>
          {data.recentMoods.map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <div>
                <strong>
                  {item.user.lastName} {item.user.firstName}
                </strong>
                <span>
                  {formatDay(item.date)} · mood: {item.mood}
                </span>
                {item.comment ? <p>{item.comment}</p> : null}
              </div>
            </div>
          ))}
          {data.recentMoods.length === 0 ? (
            <div className="page-state">Nincs hangulati adat.</div>
          ) : null}
        </div>

        <div className="inspector-list">
          <h3>Napi kérdés kiküldések</h3>
          {data.recentDispatches.map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <div>
                <strong>{item.question.question}</strong>
                <span>
                  {item.question.topic} · {formatDate(item.sentAt)}
                </span>
                <p>
                  {item._count.answers} válasz ·{" "}
                  {item.pushSent ? "push elküldve" : "push nélkül"}
                </p>
              </div>
            </div>
          ))}
          {data.recentDispatches.length === 0 ? (
            <div className="page-state">Nincs kiküldés.</div>
          ) : null}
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
        <strong>Appban töltött idő</strong>
        <select value={days} onChange={(e) => onDaysChange(e.target.value)}>
          <option value={1}>Ma</option>
          <option value={7}>7 nap</option>
          <option value={30}>30 nap</option>
          <option value={90}>90 nap</option>
        </select>
      </div>

      <div className="inspector-stat-grid compact">
        <StatCard
          label="Összidő"
          value={formatDuration(summary.totalSeconds)}
          detail={`${summary.totalSessions ?? 0} session`}
        />
        <StatCard
          label="Aktív userek"
          value={summary.activeUsers ?? 0}
          detail="mért időszakban"
        />
        <StatCard
          label="Átlag / user"
          value={formatDuration(summary.averagePerUserSeconds)}
          detail="aktív userenként"
        />
        <StatCard
          label="Átlag session"
          value={formatDuration(summary.averageSessionSeconds)}
          detail="session hossza"
        />
      </div>

      <div className="inspector-two-column">
        <div className="inspector-list">
          <h3>Napi trend</h3>
          {daily.map((item) => (
            <div className="inspector-list-row compact" key={item.date}>
              <strong>{item.date}</strong>
              <span>
                {formatDuration(item.totalSeconds)} · {item.users} user ·{" "}
                {item.sessions} session
              </span>
            </div>
          ))}
          {!daily.length ? (
            <div className="page-state">Nincs használati adat.</div>
          ) : null}
        </div>

        <div className="inspector-list">
          <h3>Tenant ranglista</h3>
          {ranking.map((item, index) => (
            <div className="inspector-list-row" key={item.user.id}>
              <div>
                <strong>
                  {index + 1}. {item.user.lastName} {item.user.firstName}
                </strong>
                <span>
                  {item.user.email} · {item.user.role}
                </span>
                <p>
                  {formatDuration(item.totalSeconds)} · {item.sessions} session
                  · átlag {formatDuration(item.averageSessionSeconds)}
                </p>
                <small>Utolsó aktivitás: {formatDate(item.lastSeenAt)}</small>
              </div>
            </div>
          ))}
          {!ranking.length ? (
            <div className="page-state">Nincs ranglista adat.</div>
          ) : null}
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
    const events = new Set(
      [...(data.recentActivity ?? []), ...(rows ?? [])].map(
        (item) => item.event,
      ),
    );
    return [...events].sort();
  }, [data.recentActivity, rows]);

  function updateFilter(key, value) {
    onFilterChange({ ...filters, [key]: value });
  }

  return (
    <div className="inspector-activity-layout">
      <div className="inspector-stat-grid compact">
        <StatCard
          label="Események"
          value={dashboard?.totals?.events ?? 0}
          detail="utolsó 30 nap"
        />
        <StatCard
          label="Aktív user"
          value={dashboard?.totals?.activeUsersWithActivity ?? 0}
          detail={`${dashboard?.totals?.activeUsers ?? 0} aktívból`}
        />
        {(dashboard?.byCategory ?? []).map((item) => (
          <StatCard
            key={item.category}
            label={item.category}
            value={item.count}
            detail="kategória"
          />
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
        <select
          value={filters.category}
          onChange={(e) => updateFilter("category", e.target.value)}
        >
          <option value="">Minden kategória</option>
          <option value="AUDIT">AUDIT</option>
          <option value="APP">APP</option>
          <option value="SYSTEM">SYSTEM</option>
        </select>
        <select
          value={filters.event}
          onChange={(e) => updateFilter("event", e.target.value)}
        >
          <option value="">Minden esemény</option>
          {eventOptions.map((event) => (
            <option key={event} value={event}>
              {event}
            </option>
          ))}
        </select>
        <select
          value={filters.userId}
          onChange={(e) => updateFilter("userId", e.target.value)}
        >
          <option value="">Minden user</option>
          {data.users.map((item) => (
            <option key={item.id} value={item.id}>
              {item.lastName} {item.firstName}
            </option>
          ))}
        </select>
        <input
          value={filters.entityType}
          onChange={(e) => updateFilter("entityType", e.target.value)}
          placeholder="Entity type"
        />
        <input
          value={filters.entityId}
          onChange={(e) => updateFilter("entityId", e.target.value)}
          placeholder="Entity id"
        />
        <button className="secondary-button" onClick={onExport}>
          CSV export
        </button>
      </div>

      <div className="inspector-list">
        <h3>Aktivitási idővonal</h3>
        {(rows ?? []).map((item) => (
          <div className="inspector-list-row" key={item.id}>
            <div>
              <strong>{item.event}</strong>
              <span>
                {formatDate(item.createdAt)} · {item.category} · {item.source}
                {item.user
                  ? ` · ${item.user.lastName} ${item.user.firstName}`
                  : ""}
              </span>
              <p>
                {item.entityType || "EVENT"}
                {item.entityId ? ` · ${item.entityId}` : ""}
              </p>
            </div>
          </div>
        ))}
        {(rows ?? []).length === 0 ? (
          <div className="page-state">Nincs aktivitási adat.</div>
        ) : null}
      </div>

      <div className="inspector-two-column">
        <div className="inspector-list">
          <h3>Friss mood bejegyzések</h3>
          {data.recentMoods.map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <div>
                <strong>
                  {item.user.lastName} {item.user.firstName}
                </strong>
                <span>
                  {formatDay(item.date)} · mood: {item.mood}
                </span>
                {item.comment ? <p>{item.comment}</p> : null}
              </div>
            </div>
          ))}
          {data.recentMoods.length === 0 ? (
            <div className="page-state">Nincs hangulati adat.</div>
          ) : null}
        </div>

        <div className="inspector-list">
          <h3>Napi kérdés kiküldések</h3>
          {data.recentDispatches.map((item) => (
            <div className="inspector-list-row" key={item.id}>
              <div>
                <strong>{item.question.question}</strong>
                <span>
                  {item.question.topic} · {formatDate(item.sentAt)}
                </span>
                <p>
                  {item._count.answers} válasz ·{" "}
                  {item.pushSent ? "push elküldve" : "push nélkül"}
                </p>
              </div>
            </div>
          ))}
          {data.recentDispatches.length === 0 ? (
            <div className="page-state">Nincs kiküldés.</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
