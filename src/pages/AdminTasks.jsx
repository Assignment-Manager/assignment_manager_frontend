// src/pages/AdminTasks.jsx
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import api from "../api/axios";
import NotificationBell from "../components/NotificationBell";
import useAuth from "../hooks/useAuth";
import ConfirmModal from "../components/ConfirmModal";
import { toast } from "react-hot-toast";

export default function AdminTasks() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false); // small-screen actions menu
  const [deleting, setDeleting] = useState({}); // { [taskId]: true } when deleting
  const [confirmState, setConfirmState] = useState({ isOpen: false, task: null });

  const actionsRef = useRef(null);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await api.get("/tasks"); // expects { tasks: [...] }
      setTasks(res.data.tasks || []);
    } catch (err) {
      console.error("Failed to fetch admin tasks", err);
      toast.error("Failed to fetch tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // Close actions menu when clicking outside
  useEffect(() => {
    const onDown = (e) => {
      if (!actionsRef.current) return;
      if (actionsRef.current.contains(e.target)) return;
      setActionsOpen(false);
    };
    if (actionsOpen) {
      document.addEventListener("mousedown", onDown);
    }
    return () => {
      document.removeEventListener("mousedown", onDown);
    };
  }, [actionsOpen]);

  // Close actions menu on route change
  useEffect(() => {
    setActionsOpen(false);
  }, [location.pathname]);

  // Close actions menu if user resizes to desktop width
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768) setActionsOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const goToCustomNotification = () => {
    // page to be implemented later — for now just navigate
    navigate("/admin/custom-notification");
  };

  const confirmDelete = (task) => {
    setConfirmState({ isOpen: true, task });
  };

  const handleDelete = async () => {
    const task = confirmState.task;
    setConfirmState({ isOpen: false, task: null });
    if (!task) return;

    setDeleting((s) => ({ ...s, [task._id]: true }));

    try {
      await api.delete(`/tasks/${task._id}`);
      setTasks((prev) => prev.filter((t) => t._id !== task._id));
      toast.success(`Task "${task.title}" deleted.`);
    } catch (err) {
      console.error("Failed to delete task", err);
      toast.error(err?.response?.data?.message || "Failed to delete task");
    } finally {
      setDeleting((s) => {
        const copy = { ...s };
        delete copy[task._id];
        return copy;
      });
    }
  };

  // unified button class for header actions (keeps sizing consistent)
  const actionBtnClass =
    "inline-flex items-center gap-2 rounded-md px-4 py-2 text-[17px] font-medium transition";

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 flex items-center gap-3">
            {/* <span className="text-2xl">📋</span> */}
            <span>Admin Dashboard</span>
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            All assigned tasks and quick actions.
          </p>
        </div>

        {/* Actions: desktop */}
        <div className="hidden md:flex items-center gap-3">
          {/* Notification */}
          <div className="flex items-center">
            <NotificationBell />
          </div>

          {/* Primary actions */}
          <div className="flex items-center gap-3">
            <Link
              to="/admin/create-task"
              className={`${actionBtnClass} bg-indigo-600 text-white hover:bg-indigo-700 py-4`}
              aria-label="Create Task"
              role="button"
            >
              + Create Task <span className="text-indigo-200">→</span>
            </Link>

            <Link
              to="/admin/add-user"
              className={`${actionBtnClass} bg-green-600 text-white hover:bg-green-700 py-4`}
              aria-label="Add User"
              role="button"
            >
              + Add User <span className="text-green-200">→</span>
            </Link>

            <Link
              to="/admin/users"
              className={`${actionBtnClass} bg-blue-600 text-white hover:bg-blue-700 py-4`}
              aria-label="All Users"
            >
              👥 All Users
            </Link>

            <button
              onClick={goToCustomNotification}
              className={`${actionBtnClass} bg-teal-600 text-white hover:bg-teal-700 py-4`}
              aria-label="Custom Notification"
            >
              🔔 Custom Notification
            </button>
          </div>

          {/* Spacer to separate actions from user block */}
          <div className="w-px h-6 bg-gray-200 mx-2" />

          {/* User info + logout grouped and aligned (left-aligned) */}
          <div className="flex items-center gap-4">
            {/* Visible card around name/role */}
            <div className="border border-gray-200 rounded-md bg-gray-50 px-3 py-2">
              <div className="flex flex-col items-start text-left">
                <div className="text-[16px] font-medium text-gray-800">
                  {user?.firstname} {user?.lastname}
                </div>
                <div className="text-sm text-gray-500 mt-0.5">{user?.role}</div>
              </div>
            </div>

            <div className="ml-2">
              <button
                type="button"
                onClick={handleLogout}
                className="btn-danger w-full py-3 ml-2"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Actions: mobile (compact) */}
        <div
          className="flex md:hidden items-center gap-2 justify-end"
        >
          <NotificationBell />

          <div className="relative" ref={actionsRef}>
            <button
              onClick={() => setActionsOpen((s) => !s)}
              className="p-2 rounded-md bg-gray-100 hover:bg-gray-200 ring-1 ring-gray-200 shadow-sm"
              aria-label="Open actions"
            >
              <span className="sr-only">Open actions</span>
              <svg
                className="w-5 h-5 text-gray-700"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden
              >
                <path d="M6 10a2 2 0 11-4 0 2 2 0 014 0zm6 0a2 2 0 11-4 0 2 2 0 014 0zm6 0a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </button>

            {actionsOpen && (
              <div
                className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-40 transform origin-top-right animate-fade-in"
                style={{ animationDuration: "180ms" }}
              >
                <div className="py-3 px-2 space-y-3">
                  <Link
                    to="/admin/create-task"
                    className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded"
                    onClick={() => setActionsOpen(false)}
                  >
                    Create Task
                  </Link>

                  <Link
                    to="/admin/add-user"
                    className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded"
                    onClick={() => setActionsOpen(false)}
                  >
                    Add User
                  </Link>

                  <Link
                    to="/admin/users"
                    className="block px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded"
                    onClick={() => setActionsOpen(false)}
                  >
                    All Users
                  </Link>

                  <button
                    onClick={() => {
                      goToCustomNotification();
                      setActionsOpen(false);
                    }}
                    className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 rounded"
                  >
                    🔔 Custom Notification
                  </button>

                  <div className="border-t border-gray-100" />

                  {/* Admin info card (more visible) */}
                  <div className="px-4">
                    <div className="border border-gray-200 rounded-md bg-gray-50 p-3">
                      <div className="flex flex-col items-start gap-1">
                        <div className="text-sm font-medium text-gray-800">
                          {user?.firstname} {user?.lastname}
                        </div>
                        <div className="text-xs text-gray-500">
                          {user?.role}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      <button
                        onClick={() => {
                          handleLogout();
                          setActionsOpen(false);
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm text-red-600 border border-red-600 hover:bg-red-600 hover:text-white transition"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-gray-600">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="text-gray-600">No tasks found</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tasks.map((task) => (
            <article
              key={task._id}
              className="glass-card p-5 flex flex-col"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-semibold text-indigo-700 truncate">
                    {task.title}
                  </h2>
                  <p className="text-sm text-gray-700 mt-2 line-clamp-3">
                    {task.description}
                  </p>
                </div>

                <div className="flex-shrink-0 flex flex-col items-end gap-2">
                  <div className="flex items-center gap-2">
                    {task.isOverdue && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-800">
                        Overdue
                      </span>
                    )}

                    <span
                      className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${
                        task.status === "Completed"
                          ? "bg-green-100 text-green-800"
                          : task.status === "Not Started"
                          ? "bg-gray-100 text-gray-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {task.status ||
                        (task.isCompleted ? "Completed" : "Pending")}
                    </span>
                  </div>

                  <div className="text-xs text-gray-500">
                    {task.completedCount}/{task.totalAssigned}
                  </div>
                </div>
              </div>

              <div className="mt-3 text-sm text-gray-600">
                <div>
                  <strong>Created:</strong>{" "}
                  {new Date(task.createdAt).toLocaleString()}
                </div>
                {task.deadline && (
                  <div>
                    <strong>Deadline:</strong>{" "}
                    {new Date(task.deadline).toLocaleString()}
                  </div>
                )}
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">Assigned</div>
                  <div className="text-xs text-gray-500">{task.progress}%</div>
                </div>

                {/* Progress bar */}
                <div className="mt-2">
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${task.progress}%` }}
                      className="h-full rounded-full bg-indigo-500"
                    />
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {Array.isArray(task.assignedTo) &&
                  task.assignedTo.length > 0 ? (
                    task.assignedTo.map((a, idx) => {
                      const u = a.userId || {};
                      return (
                        <div
                          key={u._id || idx}
                          className="text-xs px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center gap-2"
                          title={
                            a.isCompleted
                              ? `Completed at: ${
                                  a.completedAt
                                    ? new Date(a.completedAt).toLocaleString()
                                    : ""
                                }`
                              : "Not completed"
                          }
                        >
                          <span className="truncate max-w-[10rem]">
                            {u.firstname
                              ? `${u.firstname} ${u.lastname || ""}`
                              : u.email || "Unknown"}
                          </span>
                          {a.isCompleted && (
                            <span className="ml-1 text-green-600 font-medium">
                              ✓
                            </span>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-xs text-gray-500">
                      No users assigned
                    </div>
                  )}
                </div>
              </div>

              {task.adminFileUrl && (
                <a
                  href={task.adminFileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-3 text-sm text-blue-600 hover:underline"
                >
                  View assignment file
                </a>
              )}

              {/* Card actions */}
              <div className="mt-4 flex items-center gap-2">
                <Link
                  to={`/admin/tasks/${task._id}/edit`}
                  className="inline-flex items-center gap-2 rounded-md bg-yellow-500 px-3 py-1.5 text-sm text-white hover:bg-yellow-600 transition"
                  aria-label={`Edit ${task.title}`}
                >
                  Edit
                </Link>

                <Link
                  to={`/admin/tasks/${task._id}`}
                  className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                >
                  Details
                </Link>

                {/* DELETE BUTTON */}
                <button
                  onClick={() => confirmDelete(task)}
                  disabled={!!deleting[task._id]}
                  className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition ${
                    deleting[task._id]
                      ? "bg-gray-200 text-gray-600 cursor-not-allowed border border-gray-200"
                      : "bg-red-100 text-red-700 hover:bg-red-200 border border-red-100"
                  }`}
                  aria-label={`Delete ${task.title}`}
                >
                  {deleting[task._id] ? (
                    <span className="text-xs">Deleting…</span>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M1 7h22M10 3h4a1 1 0 011 1v1H9V4a1 1 0 011-1z"
                        />
                      </svg>
                      <span>Delete</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState({ isOpen: false, task: null })}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Are you sure you want to delete "${confirmState.task?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        isDanger={true}
      />
    </div>
  );
}
