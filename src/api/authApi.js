// src/api/authApi.js

import { http } from './http';

export async function loginGlobal({ email, password }) {
  const res = await http.post('/auth/login-global', {
    email,
    password,
  });

  return res.data;
}

export async function changeMyPassword(data) {
  const res = await http.patch('/users/me/password', data);
  return res.data;
}
