// src/contexts/AuthProvider.jsx
import React, { useState, useEffect } from "react";
import api from "../api/axios";
import { AuthContext } from "./AuthContext";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const setAuthToken = (token) => {
    if (token) {
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      localStorage.setItem("token", token);
    } else {
      delete api.defaults.headers.common["Authorization"];
      localStorage.removeItem("token");
    }
  };

  const login = async ({ email, password }) => {
    const res = await api.post("/auth/login", { email, password });
    const token = res.data.token;
    setAuthToken(token);
    setUser(res.data.user);
    return res.data; // { token, user }
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  const register = (payload) => api.post("/auth/register", payload);

  // Rehydrate on start (if token present, optionally fetch /auth/me)
  useEffect(() => {
    const init = async () => {
      const token = localStorage.getItem("token");
      if (token) {
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        try {
          // Optionally verify token & fetch user from backend
          const res = await api.get("/auth/me");
          setUser(res.data.user);
        } catch (err) {
          console.warn("Token invalid or /auth/me failed, clearing token", err);
          setAuthToken(null);
        }
      }
      setLoadingAuth(false);
    };
    init();
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, setUser, login, logout, register, loadingAuth }}
    >
      {children}
    </AuthContext.Provider>
  );
}
