// src/api/axios.js
import axios from "axios";
const BASE = "https://assignmentmanager.duckdns.org";
// const BASE = "http://localhost:5000"; // --- IGNORE ---
const baseNoSlash = BASE.replace(/\/+$/, "");

const api = axios.create({
  baseURL: `${baseNoSlash}/api`,
  timeout: 15000,
  withCredentials: false,
});

// Attach token automatically from localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (err) => Promise.reject(err)
);

// Global response interceptor — logs and handles 401
api.interceptors.response.use(
  (resp) => resp,
  (err) => {
    const status = err?.response?.status;
    console.error("API error:", status, err?.response?.data || err.message);

    if (status === 401) {
      // token expired/invalid — clear local auth state
      try {
        localStorage.removeItem("token");
      } catch {
        /* ignore */
      }

      // Helpful debug warning
      console.warn("[API] 401 Unauthorized — token removed from localStorage.");
    }

    return Promise.reject(err);
  }
);

export default api;
