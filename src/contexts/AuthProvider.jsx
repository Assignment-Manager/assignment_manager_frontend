import React, { useState, useEffect } from "react";
import api from "../api/axios";
import authService from "../api/services/auth.service";
import { AuthContext } from "./AuthContext";

/**
 * Instrumented AuthProvider (uses authService)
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
      const data = await authService.login({ email, password });
      const { token, user: returnedUser } = data;
      if (!token) throw new Error("No token returned from server");
      setAuthToken(token, remember);
      setUser(returnedUser || null);
      return data;
    } finally {
      setLoadingAuth(false);
    }
  };

  const logout = async ({ notifyServer = false } = {}) => {
    if (notifyServer) {
      try {
        await authService.logout();
      } catch (err) {
        console.warn("Server logout failed (ignored)", err);
      }
    }
    setAuthToken(null);
    setUser(null);
  };

  const register = async (payload) => {
    return await authService.register(payload);
  };

  // Rehydrate on start: try localStorage, then sessionStorage; fetch /auth/me to verify
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const token =
          localStorage.getItem("token") || sessionStorage.getItem("token");

        if (token) {
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
          const data = await authService.getMe();
          if (!mounted) return;
          setUser(data.user || null);
        }
      } catch (err) {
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
