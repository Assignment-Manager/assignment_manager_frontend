// src/pages/ForgotPassword.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const submit = async (e) => {
    e?.preventDefault?.();
    setError("");
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      // Adjust endpoint if your backend uses a different route
      await api.post("/auth/forgot-password", { email });

      alert(
        "If that email exists, we sent password reset instructions. Check your inbox."
      );
      navigate("/login");
    } catch (err) {
      console.error("Forgot password error", err);
      setError(
        err?.response?.data?.message || "Failed to send reset email. Try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4">
      <div className="w-full max-w-xl bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-slate-100 max-h-[calc(100vh-7rem)]">
        <div className="md:flex h-full">
          {/* Brand panel */}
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
                Forgot your password? We’ll send an email to reset it.
              </p>
            </div>
          </div>

          {/* Form panel */}
          <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col">
            <div className="overflow-auto pr-2">
              <h2 className="text-2xl md:text-3xl font-bold text-slate-800 mb-3">
                Reset your password
              </h2>
              <p className="text-sm text-slate-500 mb-6">
                Enter the email associated with your account and we'll send
                instructions.
              </p>

              <form onSubmit={submit} className="space-y-5">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-slate-700 mb-2"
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
                    className="w-full text-lg rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 ml-[2px] mb-[2px]"
                  />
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
                  {loading ? "Sending..." : "Send reset email"}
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
