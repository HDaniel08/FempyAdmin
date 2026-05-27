// src/api/usersApi.js

import { http } from './http';

export async function getUsers() {
  const res = await http.get('/admin/users');
  return res.data;
}

export async function getUserSupport(id) {
  const res = await http.get(`/admin/users/${id}/support`);
  return res.data;
}

export async function createUser(data) {
  const res = await http.post('/admin/users', data);
  return res.data;
}

export async function updateUser(id, data) {
  const res = await http.patch(`/admin/users/${id}`, data);
  return res.data;
}

export async function setUserPassword(id, data) {
  const res = await http.patch(`/admin/users/${id}/password`, data);
  return res.data;
}

export async function deactivateUser(id) {
  const res = await http.patch(`/admin/users/${id}/deactivate`);
  return res.data;
}

export async function activateUser(id) {
  const res = await http.patch(`/admin/users/${id}/activate`);
  return res.data;
}

export async function assignUserPosition(id, positionId) {
  const res = await http.patch(`/admin/users/${id}/position`, {
    positionId,
  });
  return res.data;
}
