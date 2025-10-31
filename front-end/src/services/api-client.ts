// src/services/api-client.ts
import axios from "axios";
import { loadConfig } from "../configs/global-config";

let api: ReturnType<typeof axios.create> | null = null;

export async function getApiClient() {
  if (api) return api;

  const config = await loadConfig();
  api = axios.create({
    baseURL: config.apiUrl,
    headers: {
      "Content-Type": "application/json",
    },
  });

  // ✅ Optional: tự động gắn Authorization token nếu có
  api.interceptors.request.use((req) => {
    const token = localStorage.getItem("idToken");
    if (token) req.headers.Authorization = `Bearer ${token}`;
    return req;
  });

  return api;
}
