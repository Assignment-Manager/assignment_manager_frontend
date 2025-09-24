import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import useAuth from "../hooks/useAuth";

// Styled CreateUser page — consistent with ResetPassword look & feel
export default function CreateUser() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    password: "",
    role: "user",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    // small client-side validation
    if (!data.firstname || !data.lastname) {
      setError("First and last name are required.");
      return;
    }
    if (!data.email) {
      setError("Email is required.");
      return;
    }
    if (!data.password || data.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/add-user", data);
      alert("User created");
      navigate("/admin/tasks");
    } catch (err) {
      console.error("Add user failed", err);
      setError(err?.response?.data?.message || "Add user failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4">
      <div className="w-full max-w-4xl bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        <div className="md:flex h-full">
          {/* Left illustration / intro */}
          <div className="hidden md:flex md:w-1/2 items-center justify-center bg-indigo-600 px-8 py-12">
            <div className="text-center text-white px-6">
              <div className="w-24 h-24 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-4">
                <svg
                  className="w-12 h-12 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 2v20"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M5 7h14"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M5 17h14"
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
                Create an account for a team member — set role and credentials.
              </p>

              <div className="mt-6 text-xs text-indigo-100/70">
                Admin:{" "}
                <span className="font-medium">{user?.firstname || "—"}</span>
              </div>
            </div>
          </div>

          {/* Right: form */}
          <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col">
            <div className="overflow-auto pr-2">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold text-slate-800">
                    Add a new user
                  </h2>
                  <p className="text-sm text-slate-500">
                    Create an account for a team member — set role and
                    credentials.
                  </p>
                </div>

                {/* Back button adjusted: visible on all sizes, consistent with header styles */}
                <button
                  type="button"
                  onClick={() => navigate("/admin/tasks")}
                  className="inline-flex items-center gap-2 rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition mt-[2px]"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                  Back
                </button>
              </div>

              <form onSubmit={submit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      First name
                    </label>
                    <input
                      required
                      value={data.firstname}
                      onChange={(e) =>
                        setData({ ...data, firstname: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      placeholder="Enter first name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Last name
                    </label>
                    <input
                      required
                      value={data.lastname}
                      onChange={(e) =>
                        setData({ ...data, lastname: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      placeholder="Enter last name"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Email
                  </label>
                  <input
                    required
                    type="email"
                    value={data.email}
                    onChange={(e) =>
                      setData({ ...data, email: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    placeholder="Enter email"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      required
                      type={showPassword ? "text" : "password"}
                      value={data.password}
                      onChange={(e) =>
                        setData({ ...data, password: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 pr-28 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                      placeholder="Enter temporary password"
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

                    <span className="absolute right-20 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      min 6 chars
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Role
                  </label>
                  <select
                    value={data.role}
                    onChange={(e) => setData({ ...data, role: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                {error && (
                  <div className="rounded-md bg-red-50 border border-red-100 p-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {/* actions appear in sticky footer below — keep form uncluttered */}
              </form>
            </div>

            {/* Sticky footer with actions */}
            <div className="mt-4 sticky bottom-0 bg-white/70 backdrop-blur-sm pt-3 -mx-6 px-6 pb-6 border-t border-slate-100">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate("/admin/tasks")}
                  type="button"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  onClick={submit}
                  disabled={loading}
                  className="flex-1 inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-green-600 to-green-500 py-3 px-4 text-lg font-semibold text-white shadow hover:from-green-700 hover:to-green-600 transition disabled:opacity-60"
                >
                  {loading ? "Creating..." : "Create User"}
                </button>
              </div>

              <div className="mt-3 text-center text-xs text-slate-400">
                © {new Date().getFullYear()} Assignment Manager
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
