// src/api/positionsApi.js

import { http } from './http';

export async function getPositions() {
  const res = await http.get('/admin/positions');
  return res.data;
}

export async function createPosition(data) {
  const res = await http.post('/admin/positions', data);
  return res.data;
}

export async function updatePosition(id, data) {
  const res = await http.patch(`/admin/positions/${id}`, data);
  return res.data;
}

export async function deletePosition(id) {
  const res = await http.delete(`/admin/positions/${id}`);
  return res.data;
}