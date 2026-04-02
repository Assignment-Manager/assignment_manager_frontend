// src/App.jsx
import React, { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import useAuth from "./hooks/useAuth";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Tasks from "./pages/Tasks";
import AdminTasks from "./pages/AdminTasks";
import CreateTask from "./pages/CreateTask";
import CreateUser from "./pages/CreateUser";
import EditTask from "./pages/EditTask";
import TaskDetails from "./pages/TaskDetails";
import AdminCustomNotification from "./pages/AdminCustomNotification";
import AdminUsers from "./pages/AdminUsers";
import { requestAndSaveToken, onMessageListener } from "./firebase";
import { Toaster, toast } from "react-hot-toast";

// Main guard
function PrivateRoute({ children }) {
  const { user, loadingAuth } = useAuth();
  if (loadingAuth) return null;
  return user ? children : <Navigate to="/login" replace />;
}

// Admin-only guard
function AdminRoute({ children }) {
  const { user, loadingAuth } = useAuth();
  if (loadingAuth) return null;
  return user?.role === "admin" ? (
    children
  ) : (
    <Navigate to="/tasks/me" replace />
  );
}

export default function App() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    // Ask permission, get token and POST to backend
    (async () => {
      try {
        await requestAndSaveToken();
      } catch (err) {
        console.error("requestAndSaveToken failed:", err);
      }
    })();

    // Listen for foreground messages — onMessage returns an unsubscribe function
    let unsubscribe = null;
    try {
      unsubscribe = onMessageListener((payload) => {
        console.log("Foreground message received:", payload);
        // NotificationBell will catch this event and verify against DB before popping up a toast
        // This prevents admins sharing the same browser token from seeing user notifications
        window.dispatchEvent(new CustomEvent("push-notification"));
      });
    } catch (err) {
      console.error("onMessageListener error:", err);
    }

    return () => {
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [user]);

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md shadow-md border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Toaster position="top-right" />
            <div className="h-16 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-2xl">📌</span>
                <h1 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100 tracking-tight">
                  Assignment Manager
                </h1>
              </div>
            </div>
          </div>
        </header>

        <main className="pt-20 p-4">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route
              path="/tasks/me"
              element={
                <PrivateRoute>
                  <Tasks />
                </PrivateRoute>
              }
            />
            <Route
              path="/admin/tasks"
              element={
                <AdminRoute>
                  <AdminTasks />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/create-task"
              element={
                <AdminRoute>
                  <CreateTask />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/add-user"
              element={
                <AdminRoute>
                  <CreateUser />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/custom-notification"
              element={
                <AdminRoute>
                  <AdminCustomNotification />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminRoute>
                  <AdminUsers />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/tasks/:id/edit"
              element={
                <AdminRoute>
                  <EditTask />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/tasks/:id"
              element={
                <AdminRoute>
                  <TaskDetails />
                </AdminRoute>
              }
            />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
