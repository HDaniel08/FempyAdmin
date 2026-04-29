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
  const token = localStorage.getItem('admin_access_token');
  const tenantSlug = localStorage.getItem('admin_tenant_slug');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (tenantSlug) {
    config.headers['x-tenant-slug'] = tenantSlug;
  }

  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    if (status === 401) {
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