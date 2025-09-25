// src/App.jsx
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
import EditTask from "./pages/EditTask"; // add import near other pages
import TaskDetails from "./pages/TaskDetails";
import AdminCustomNotification from "./pages/AdminCustomNotification";
// Main guard: ensures user is authenticated
function PrivateRoute({ children }) {
  const { user, loadingAuth } = useAuth();
  if (loadingAuth) return null; // optionally render a spinner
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
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        {/* Fixed header */}
        <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md shadow-md border-b border-gray-200 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="h-16 flex items-center justify-between">
              {/* Left Section - Logo / Title */}
              <div className="flex items-center gap-2">
                <span className="text-2xl">📌</span>
                <h1 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-100 tracking-tight">
                  Assignment Manager
                </h1>
              </div>
            </div>
          </div>
        </header>

        {/* Main needs top padding to avoid being hidden behind fixed header. */}
        <main className="pt-20 p-4">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />

            {/* Protected (authenticated) routes */}
            <Route
              path="/tasks/me"
              element={
                <PrivateRoute>
                  <Tasks />
                </PrivateRoute>
              }
            />

            {/* Admin routes */}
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
            {/* Default redirect → login */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
