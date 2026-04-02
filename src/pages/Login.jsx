// src/pages/Login.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { requestAndSaveToken } from "../firebase";
import { toast } from "react-hot-toast";

export default function Login() {
  const { login, setUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const submit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please provide both email and password.");
      return;
    }

    try {
      setLoading(true);
      const res = await login({ email, password, remember });

      // -------------------------
      // Save auth token (if present)
      // -------------------------
      const possibleToken =
        res?.token ||
        res?.data?.token ||
        res?.accessToken ||
        res?.data?.accessToken;
      if (possibleToken) {
        localStorage.setItem("token", possibleToken);
      } else {
        console.warn(
          "No token found on login response; ensure login() stores/returns JWT"
        );
      }

      // Update auth state
      if (res.user) setUser(res.user);

      // -------------------------
      // SEND ANY QUEUED FCM TOKEN (background, non-blocking)
      // -------------------------
      const API_BASE = "https://assignmentmanager.duckdns.org".replace(
        /\/+$/,
        ""
      );
      const pending = localStorage.getItem("fcm_pending");

      if (pending) {
        // fire-and-forget async IIFE
        (async () => {
          try {
            const authToken = localStorage.getItem("token");
            if (!authToken) {
              console.warn("No auth token to send pending FCM token.");
              return;
            }
            const sendRes = await fetch(`${API_BASE}/api/fcm/token`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${authToken}`,
              },
              body: JSON.stringify({ token: pending }),
            });
            if (sendRes.ok) {
              localStorage.removeItem("fcm_pending");
              console.log("Pending FCM token sent.");
            } else {
              console.warn("Failed to send pending FCM token:", sendRes.status);
            }
          } catch (err) {
            console.error("Error sending pending FCM token (background):", err);
          }
        })();
      } else {
        // requestAndSaveToken may request permission and do network; run it async and don't await
        requestAndSaveToken()
          .then((tok) => {
            if (tok) console.log("FCM token saved (background)");
          })
          .catch((err) => {
            console.error("requestAndSaveToken (background) failed:", err);
          });
      }

      // -------------------------
      // Navigate to the appropriate page immediately
      // -------------------------
      toast.success(`Welcome back, ${res.user?.name || "User"}!`);
      if (res.user?.role === "admin") navigate("/admin/tasks");
      else navigate("/tasks/me");
    } catch (err) {
      console.error("Login failed", err);
      setError(
        err?.response?.data?.message ||
          "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4">
      <div className="w-full max-w-xl bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-slate-100 max-h-[calc(100vh-7rem)]">
        <div className="md:flex h-full">
          {/* Left / brand panel */}
          <div className="hidden md:flex md:w-1/2 items-center justify-center bg-indigo-600 px-8 py-12">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-4">
                <svg
                  className="w-10 h-10 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4 19.5C4 18.6716 4.67157 18 5.5 18H20"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M4 6.5C4 5.67157 4.67157 5 5.5 5H20"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M4 6.5V19.5"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h3 className="text-white text-2xl font-semibold mb-2">
                Assignment Manager
              </h3>
              <p className="text-indigo-100/90 text-sm">
                Sign in to manage or submit assignments. Fast, simple, and
                secure.
              </p>
            </div>
          </div>

          {/* Form panel */}
          <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col ">
            <div className="overflow-auto pr-2 hide-scrollbar">
              <h2 className="text-2xl md:text-3xl font-bold text-slate-800 mb-3">
                Welcome back
              </h2>
              <p className="text-sm text-slate-500 mb-6">
                Sign in to continue to your dashboard
              </p>

              <form onSubmit={submit} className="space-y-5">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-slate-700 mb-2 "
                  >
                    Email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full text-lg rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 ml-[2px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-slate-700 mb-2"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      className="w-full text-lg rounded-xl border border-slate-200 px-4 py-3 pr-14 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 ml-[2px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-2 px-3 py-1 rounded-md text-sm text-slate-600 hover:bg-slate-50"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  {/* Subtle password hint (no checklist) */}
                  <div className="mt-2 text-xs text-slate-400">
                    Password should be 8–25 characters and include uppercase,
                    lowercase, a number and a special character.
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label className="inline-flex items-center gap-2 text-slate-600">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Remember me
                  </label>

                  <Link
                    to="/forgot-password"
                    className="text-indigo-600 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                {error && (
                  <div className="rounded-md bg-red-50 border border-red-100 p-3 text-sm text-red-700">
                    {error}
                  </div>
                )}
              </form>
            </div>

            {/* Sticky actions */}
            <div className="mt-4 sticky bottom-0 bg-white/70 backdrop-blur-sm pt-3 -mx-6 px-6 pb-6 border-t border-slate-100">
              <div className="flex items-center gap-3">
                <button
                  onClick={submit}
                  disabled={loading}
                  className="flex-1 inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 py-3 px-4 text-lg font-semibold text-white shadow hover:from-indigo-700 hover:to-indigo-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? "Signing in..." : "Sign in"}
                </button>

                <Link
                  to="/register"
                  className="inline-flex items-center justify-center px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Create account
                </Link>
              </div>
            </div>

            <div className="mt-3 text-center text-xs text-slate-400">
              © {new Date().getFullYear()} Assignment Manager — Built with ❤️
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
