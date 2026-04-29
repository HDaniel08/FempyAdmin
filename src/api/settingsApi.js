// src/api/settingsApi.js

import { http } from './http';

export async function getSettings() {
  const res = await http.get('/admin/settings');
  return res.data;
}

export async function updateSettings(data) {
  const res = await http.patch('/admin/settings', data);
  return res.data;
}