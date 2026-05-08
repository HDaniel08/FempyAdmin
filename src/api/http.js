// src/api/http.js

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export const http = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

http.interceptors.request.use((config) => {
  const isSuperAdminRequest = String(config.url || '').startsWith('/super-admin');
  const token = isSuperAdminRequest
    ? localStorage.getItem('super_admin_access_token')
    : localStorage.getItem('admin_access_token');
  const tenantSlug = localStorage.getItem('admin_tenant_slug');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (tenantSlug && !isSuperAdminRequest) {
    config.headers['x-tenant-slug'] = tenantSlug;
  }

  if (isSuperAdminRequest) {
    const supportSessionId = localStorage.getItem('super_admin_support_session_id');
    if (supportSessionId) {
      config.headers['x-support-session-id'] = supportSessionId;
    }
  }

  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    if (status === 401) {
      if (String(error?.config?.url || '').startsWith('/super-admin')) {
        localStorage.removeItem('super_admin_access_token');
        localStorage.removeItem('super_admin_user');
        if (window.location.pathname !== '/super-admin/login') {
          window.location.href = '/super-admin/login';
        }
        return Promise.reject(error);
      }

      localStorage.removeItem('admin_access_token');
      localStorage.removeItem('admin_tenant_slug');
      localStorage.removeItem('admin_user');
      localStorage.removeItem('admin_tenant');

      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);
