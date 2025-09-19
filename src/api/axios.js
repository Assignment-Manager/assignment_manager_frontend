// src/api/axios.js
import axios from "axios";

const api = axios.create({
  baseURL: "https://535fde313449.ngrok-free.app/api",
  withCredentials: true,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (err) => Promise.reject(err)
);

// Optional: global response error logger (helpful in dev)
api.interceptors.response.use(
  (r) => r,
  (err) => {
    console.error(
      "API error:",
      err?.response?.status,
      err?.response?.data || err.message
    );
    return Promise.reject(err);
  }
);

export default api;
