// src/pages/Register.jsx
import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import useAuth from "../hooks/useAuth";

const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,25}$/;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  // helper: compute password rule checks
  const passwordChecks = (pw = "") => {
    return {
      length: pw.length >= 8 && pw.length <= 25,
      lowercase: /[a-z]/.test(pw),
      uppercase: /[A-Z]/.test(pw),
      digit: /\d/.test(pw),
      special: /[\W_]/.test(pw),
      full: passwordPattern.test(pw),
    };
  };

  const checks = passwordChecks(data.password);

  const submit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError("");

    if (!data.firstname || !data.lastname || !data.email || !data.password) {
      setError("Please fill in all required fields.");
      return;
    }

    if (data.password !== data.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    // validate against pattern
    if (!passwordPattern.test(data.password)) {
      setError(
        "Password must be 8–25 characters and include uppercase, lowercase, a number and a special character."
      );
      return;
    }

    try {
      setLoading(true);
      await register({
        firstname: data.firstname,
        lastname: data.lastname,
        email: data.email,
        password: data.password,
      });
      // success
      alert("Registered successfully! Please login.");
      navigate("/login");
    } catch (err) {
      console.error("Register failed", err);
      setError(
        err?.response?.data?.message || "Register failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // small UI row for a check item
  const CheckItem = ({ ok, children }) => (
    <div className="flex items-center gap-2 text-xs">
      <span
        className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-white text-[10px] font-bold ${
          ok ? "bg-green-500" : "bg-gray-200 text-gray-500"
        }`}
        aria-hidden
      >
        {ok ? "✓" : "•"}
      </span>
      <span className={`text-xs ${ok ? "text-gray-700" : "text-gray-400"}`}>
        {children}
      </span>
    </div>
  );

  return (
    // Use min-height relative to viewport but do NOT use h-screen (App header sits above)
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4">
      {/* Card: limit height to avoid overflow of the document */}
      <div className="w-full max-w-3xl bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-slate-100 max-h-[calc(100vh-5rem)]">
        <div className="md:flex h-full">
          {/* Left / Brand */}
          <div className="hidden md:flex md:w-1/2 items-center justify-center bg-indigo-600 px-8 py-12">
            <div className="text-center">
              <div className="w-24 h-24 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-4">
                <svg
                  className="w-12 h-12 text-white"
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
                Join Assignment Manager
              </h3>
              <p className="text-indigo-100/90 text-sm">
                Create your account to submit or manage assignments. Fast,
                simple, and secure.
              </p>
            </div>
          </div>

          {/* Form panel: vertical layout so sticky bottom works */}
          <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col">
            {/* scrollable content area (scrolls if needed).
                max-h tuned so sticky footer remains visible on small viewports.
                Adjust calc(...) if your header/footer sizes differ. */}
            <div className="overflow-auto pr-2 max-h-[calc(100vh-14rem)] hide-scrollbar">
              <h2 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">
                Create an account
              </h2>
              <p className="text-sm text-slate-500 mb-6">
                Start submitting assignments or managing your classes.
              </p>

              <form onSubmit={submit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      First name
                    </label>
                    <input
                      type="text"
                      value={data.firstname}
                      onChange={(e) =>
                        setData({ ...data, firstname: e.target.value })
                      }
                      placeholder="First name"
                      required
                      className="w-full text-lg rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 ml-[2px]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Last name
                    </label>
                    <input
                      type="text"
                      value={data.lastname}
                      onChange={(e) =>
                        setData({ ...data, lastname: e.target.value })
                      }
                      placeholder="Last name"
                      required
                      className="w-full text-lg rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 ml-[2px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Email
                  </label>
                  <input
                    type="email"
                    value={data.email}
                    onChange={(e) =>
                      setData({ ...data, email: e.target.value })
                    }
                    placeholder="you@example.com"
                    required
                    className="w-full text-lg rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 ml-[2px]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={data.password}
                      onChange={(e) =>
                        setData({ ...data, password: e.target.value })
                      }
                      placeholder="Create a password"
                      required
                      className="w-full text-lg rounded-xl border border-slate-200 px-4 py-3 pr-28 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 ml-[2px]"
                      aria-describedby="password-requirements"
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

                  {/* Password requirement checklist (live) */}
                  <div
                    id="password-requirements"
                    className="mt-3 grid grid-cols-1 gap-1 max-w-md"
                  >
                    <CheckItem ok={checks.length}>8–25 characters</CheckItem>
                    <CheckItem ok={checks.lowercase}>
                      At least one lowercase
                    </CheckItem>
                    <CheckItem ok={checks.uppercase}>
                      At least one uppercase
                    </CheckItem>
                    <CheckItem ok={checks.digit}>At least one number</CheckItem>
                    <CheckItem ok={checks.special}>
                      At least one special character
                    </CheckItem>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Confirm password
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={data.confirmPassword}
                    onChange={(e) =>
                      setData({ ...data, confirmPassword: e.target.value })
                    }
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

                <div className="text-xs text-slate-400 mt-2">
                  By creating an account you agree to our{" "}
                  <span className="text-indigo-600">Terms</span> and{" "}
                  <span className="text-indigo-600">Privacy Policy</span>.
                </div>
              </form>
            </div>

            {/* Sticky bottom actions — always visible inside card */}
            <div className="mt-4 sticky bottom-0 z-10 bg-white/90 backdrop-blur-sm pt-3 -mx-6 px-6 pb-6 border-t border-slate-100">
              <div className="flex items-center gap-3">
                <button
                  onClick={submit}
                  disabled={loading}
                  className="flex-1 inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 py-3 px-4 text-lg font-semibold text-white shadow hover:from-indigo-700 hover:to-indigo-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? "Registering..." : "Register"}
                </button>

                <Link
                  to="/login"
                  className="inline-flex items-center justify-center px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Login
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
