// src/api/dashboardApi.js

import { http } from './http';

export async function getDashboardSummary(params = {}) {
  const res = await http.get('/admin/dashboard/summary', {
    params,
  });

  return res.data;
}