// src/contexts/AuthProvider.jsx
import React, { useState, useEffect } from "react";
import api from "../api/axios";
import { AuthContext } from "./AuthContext";

/**
 * AuthProvider
 * - login({ email, password, remember }) -> { token, user }
 * - logout({ notifyServer }) -> clears token locally (optionally notify server)
 * - register(payload) -> returns api response
 *
 * Exposes:
 *  { user, setUser, login, logout, register, loadingAuth }
 */
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const setAuthToken = (token, remember = true) => {
    if (token) {
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      if (remember) {
        localStorage.setItem("token", token);
        sessionStorage.removeItem("token");
      } else {
        sessionStorage.setItem("token", token);
        localStorage.removeItem("token");
      }
    } else {
      delete api.defaults.headers.common["Authorization"];
      localStorage.removeItem("token");
      sessionStorage.removeItem("token");
    }
  };

  const login = async ({ email, password, remember = true }) => {
    setLoadingAuth(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      const { token, user: returnedUser } = res.data;
      if (!token) throw new Error("No token returned from server");
      setAuthToken(token, remember);
      setUser(returnedUser || null);
      return res.data;
    } finally {
      setLoadingAuth(false);
    }
  };

  const logout = async ({ notifyServer = false } = {}) => {
    // clear locally immediately
    setAuthToken(null);
    setUser(null);

    if (notifyServer) {
      try {
        await api.post("/auth/logout");
      } catch (err) {
        // ignore network errors for logout
        console.warn("Server logout failed (ignored)", err);
      }
    }
  };

  const register = async (payload) => {
    const res = await api.post("/auth/register", payload);
    return res.data;
  };

  // Rehydrate on start: try localStorage, then sessionStorage; fetch /auth/me to verify
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const token =
        localStorage.getItem("token") || sessionStorage.getItem("token");
      if (token) {
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
        try {
          const res = await api.get("/auth/me"); // should return { user }
          if (!mounted) return;
          setUser(res.data.user || null);
        } catch (err) {
          console.warn("Token invalid or /auth/me failed, clearing token", err);
          setAuthToken(null);
          if (mounted) setUser(null);
        }
      }
      if (mounted) setLoadingAuth(false);
    };

    init();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, setUser, login, logout, register, loadingAuth }}
    >
      {children}
    </AuthContext.Provider>
  );
}
