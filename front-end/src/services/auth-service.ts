// src/services/auth-service.ts
import { getApiClient } from "./api-client";

export async function login(username: string, password: string) {
  const api = await getApiClient();
  const res = await api.post("/auth/login", { username, password });

  // lưu token
  localStorage.setItem("idToken", res.data.idToken);
  localStorage.setItem("accessToken", res.data.accessToken);
  localStorage.setItem("refreshToken", res.data.refreshToken);

  return res.data;
}

export async function register(username: string, password: string, email: string) {
  const api = await getApiClient();
  const res = await api.post("/auth/register", { username, password, email });
  return res.data;
}

export async function confirmRegister(username: string, code: string) {
  const api = await getApiClient();
  const res = await api.post("/auth/confirm", { username, code });
  return res.data;
}

export async function getCurrentUser() {
  const api = await getApiClient();
  const res = await api.get("/auth/me");
  return res.data;
}