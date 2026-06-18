import { http } from "./http";

export async function superAdminLogin({ email, password }) {
  const res = await http.post("/super-admin/login", { email, password });
  return res.data;
}

export async function getSuperAdminMe() {
  const res = await http.get("/super-admin/me");
  return res.data;
}

export async function getPlatformTenants() {
  const res = await http.get("/super-admin/tenants");
  return res.data;
}

export async function getSuperAdminDashboard() {
  const res = await http.get("/super-admin/dashboard");
  return res.data;
}

export async function getAppVersionPolicy() {
  const res = await http.get("/super-admin/app-version");
  return res.data;
}

export async function updateAppVersionPolicy(payload) {
  const res = await http.patch("/super-admin/app-version", payload);
  return res.data;
}

export async function getPlatformAudit(params = {}) {
  const res = await http.get("/super-admin/audit", { params });
  return res.data;
}

export async function createPlatformTenant(payload) {
  const res = await http.post("/super-admin/tenants", payload);
  return res.data;
}

export async function sendSuperAdminTestEmail(payload) {
  const res = await http.post("/super-admin/email/test", payload);
  return res.data;
}

export async function updateTenantAppAccess(tenantId, enabled) {
  const res = await http.patch(`/super-admin/tenants/${tenantId}/app-access`, {
    enabled,
  });
  return res.data;
}

export async function startTenantImpersonation(tenantId, payload) {
  const res = await http.post(
    `/super-admin/tenants/${tenantId}/impersonation`,
    payload,
  );
  return res.data;
}

export async function endTenantImpersonation(tenantId, payload = {}) {
  const res = await http.post(
    `/super-admin/tenants/${tenantId}/impersonation/end`,
    payload,
  );
  return res.data;
}

export async function getTenantInspector(tenantId) {
  const res = await http.get(`/super-admin/tenants/${tenantId}/inspector`);
  return res.data;
}

export async function updateTenantInspectorUser(tenantId, userId, payload) {
  const res = await http.patch(
    `/super-admin/tenants/${tenantId}/users/${userId}`,
    payload,
  );
  return res.data;
}

export async function getTenantActivity(tenantId, params = {}) {
  const res = await http.get(`/super-admin/tenants/${tenantId}/activity`, {
    params,
  });
  return res.data;
}

export async function getTenantActivityDashboard(tenantId, params = {}) {
  const res = await http.get(
    `/super-admin/tenants/${tenantId}/activity/dashboard`,
    {
      params,
    },
  );
  return res.data;
}

export async function getTenantActivityAlerts(tenantId) {
  const res = await http.get(
    `/super-admin/tenants/${tenantId}/activity/alerts`,
  );
  return res.data;
}

export async function getTenantUsage(tenantId, params = {}) {
  const res = await http.get(`/super-admin/tenants/${tenantId}/usage`, {
    params,
  });
  return res.data;
}

export async function exportTenantActivityCsv(tenantId, params = {}) {
  const res = await http.get(`/super-admin/tenants/${tenantId}/activity.csv`, {
    params,
    responseType: "blob",
  });
  return res.data;
}

export async function startSupportSession(tenantId, payload) {
  const res = await http.post(
    `/super-admin/tenants/${tenantId}/support-sessions`,
    payload,
  );
  return res.data;
}

export async function closeSupportSession(tenantId, sessionId) {
  const res = await http.patch(
    `/super-admin/tenants/${tenantId}/support-sessions/${sessionId}/close`,
  );
  return res.data;
}

export async function cleanupActivityRetention(payload = {}) {
  const res = await http.post("/super-admin/activity/cleanup", payload);
  return res.data;
}

export async function getRedisHealth() {
  const res = await http.get("/super-admin/redis/health");
  return res.data;
}

export async function triggerBullmqTest(payload = {}) {
  const res = await http.post("/super-admin/redis/bullmq-test", payload);
  return res.data;
}

export async function getBullmqTestStatus(jobId) {
  const res = await http.get(`/super-admin/redis/bullmq-test/${jobId}`);
  return res.data;
}

export async function getContentSurfaces() {
  const res = await http.get("/super-admin/content/surfaces");
  return res.data;
}

export async function getContentTopics() {
  const res = await http.get("/super-admin/content/topics");
  return res.data;
}

export async function createContentTopic(payload) {
  const res = await http.post("/super-admin/content/topics", payload);
  return res.data;
}

export async function updateContentTopic(id, payload) {
  const res = await http.patch(`/super-admin/content/topics/${id}`, payload);
  return res.data;
}

export async function archiveContentTopic(id) {
  const res = await http.patch(`/super-admin/content/topics/${id}/archive`);
  return res.data;
}

export async function getContentItems(params = {}) {
  const res = await http.get("/super-admin/content/items", { params });
  return res.data;
}

export async function createContentItem(payload) {
  const res = await http.post("/super-admin/content/items", payload);
  return res.data;
}

export async function updateContentItem(id, payload) {
  const res = await http.patch(`/super-admin/content/items/${id}`, payload);
  return res.data;
}

export async function archiveContentItem(id) {
  const res = await http.patch(`/super-admin/content/items/${id}/archive`);
  return res.data;
}

export async function deleteContentItem(id) {
  const res = await http.post(`/super-admin/content/items/${id}/delete`);
  return res.data;
}

export async function getPlatformCampaigns() {
  const res = await http.get("/super-admin/campaigns");
  return res.data;
}

export async function getDailyQuestionCampaigns() {
  const res = await http.get("/super-admin/daily-question-campaigns");
  return res.data;
}

export async function updateDailyQuestionCampaignSchedule(scheduleId, payload) {
  const res = await http.patch(
    `/super-admin/daily-question-campaigns/schedules/${scheduleId}`,
    payload,
  );
  return res.data;
}

export async function startDailyQuestionCampaign(campaignKey, payload) {
  const res = await http.post(
    `/super-admin/daily-question-campaigns/${campaignKey}/start`,
    payload,
  );
  return res.data;
}

export async function previewPlatformPush(filters) {
  const res = await http.post("/super-admin/push/preview", { filters });
  return res.data;
}

export async function sendPlatformPush(payload) {
  const res = await http.post("/super-admin/push/send", payload);
  return res.data;
}
