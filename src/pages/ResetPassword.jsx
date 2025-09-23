// src/pages/ResetPassword.jsx
import React, { useState, useMemo } from "react";
import { useNavigate, useParams, useLocation, Link } from "react-router-dom";
import api from "../api/axios";

export default function ResetPassword() {
  const params = useParams(); // may contain token if path param used
  const location = useLocation(); // may contain ?token=...
  const navigate = useNavigate();

  // get token from either /reset-password/:token OR /reset-password?token=...
  const token = useMemo(() => {
    if (params?.token) return params.token;
    const q = new URLSearchParams(location.search);
    return q.get("token") || "";
  }, [params, location.search]);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e?.preventDefault?.();
    setError("");

    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (!token) {
      setError("Reset token missing. Use the link from your email.");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/reset-password", { token, password });
      alert("Password reset successful. Please log in with your new password.");
      navigate("/login");
    } catch (err) {
      console.error("Reset password error", err);
      setError(
        err?.response?.data?.message ||
          "Failed to reset password. Link may be expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4">
      <div className="w-full max-w-xl bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-slate-100 max-h-[calc(100vh-7rem)]">
        <div className="md:flex h-full">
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
                Enter a new password to regain access to your account.
              </p>
            </div>
          </div>

          <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col">
            <div className="overflow-auto pr-2">
              <h2 className="text-2xl md:text-3xl font-bold text-slate-800 mb-3">
                Set a new password
              </h2>
              <p className="text-sm text-slate-500 mb-6">
                Create a secure password you can remember.
              </p>

              <form onSubmit={submit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    New password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a password (min 6 characters)"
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
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Confirm password
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Repeat your password"
                    required
                    className="w-full text-lg rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 ml-[2px]"
                  />
                </div>

                {error && (
                  <div className="rounded-md bg-red-50 border border-red-100 p-3 text-sm text-red-700">
                    {error}
                  </div>
                )}
              </form>
            </div>

            <div className="mt-4 sticky bottom-0 bg-white/70 backdrop-blur-sm pt-3 -mx-6 px-6 pb-6 border-t border-slate-100">
              <div className="flex items-center gap-3">
                <button
                  onClick={submit}
                  disabled={loading}
                  className="flex-1 inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 py-3 px-4 text-lg font-semibold text-white shadow hover:from-indigo-700 hover:to-indigo-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? "Resetting..." : "Reset password"}
                </button>

                <Link
                  to="/login"
                  className="inline-flex items-center justify-center px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Back
                </Link>
              </div>
            </div>

            <div className="mt-3 text-center text-xs text-slate-400">
              © {new Date().getFullYear()} Assignment Manager
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
