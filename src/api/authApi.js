// src/api/authApi.js

import { http } from './http';

export async function loginGlobal({ email, password }) {
  const res = await http.post('/auth/login-global', {
    email,
    password,
  });

  return res.data;
}