// src/contexts/AuthProvider.jsx
import React, { useState, useEffect } from "react";
import api from "../api/axios";
import { AuthContext } from "./AuthContext";

/**
 * Instrumented AuthProvider (logs auth restore & failures)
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
      console.debug(
        "[Auth] token set (remember=%s) length=%d",
        remember,
        token.length
      );
    } else {
      delete api.defaults.headers.common["Authorization"];
      localStorage.removeItem("token");
      sessionStorage.removeItem("token");
      console.debug("[Auth] token cleared");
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
    setAuthToken(null);
    setUser(null);
    if (notifyServer) {
      try {
        await api.post("/auth/logout");
      } catch (err) {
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
      try {
        console.debug("[Auth] starting rehydrate");
        const token =
          localStorage.getItem("token") || sessionStorage.getItem("token");
        console.debug("[Auth] token found?", !!token);

        if (token) {
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
          console.debug("[Auth] calling GET /auth/me ...");
          const res = await api.get("/auth/me");
          console.debug("[Auth] /auth/me response:", res.status, res.data);
          if (!mounted) return;
          setUser(res.data.user || null);
        } else {
          console.debug("[Auth] no token stored");
        }
      } catch (err) {
        // log detailed info for debugging
        console.error(
          "[Auth] /auth/me failed:",
          err?.response?.status,
          err?.response?.data || err.message
        );
        // clear token if invalid
        setAuthToken(null);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoadingAuth(false);
      }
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
