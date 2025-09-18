// src/pages/AdminTasks.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import NotificationBell from "../components/NotificationBell";
import useAuth from "../hooks/useAuth";

export default function AdminTasks() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false); // small-screen actions menu
  const [deleting, setDeleting] = useState({}); // { [taskId]: true } when deleting

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await api.get("/tasks"); // expects { tasks: [...] }
      setTasks(res.data.tasks || []);
    } catch (err) {
      console.error("Failed to fetch admin tasks", err);
      alert("Failed to fetch tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleDelete = async (task) => {
    // cosmetic / friendly confirmation dialog
    const title = task?.title || "this task";
    const ok = window.confirm(
      `Delete "${title}"? This action cannot be undone.`
    );
    if (!ok) return;

    // mark as deleting
    setDeleting((s) => ({ ...s, [task._id]: true }));

    try {
      // call delete endpoint (your backend route: DELETE /api/tasks/:id)
      await api.delete(`/tasks/${task._id}`);

      // optimistic UI: remove from list
      setTasks((prev) => prev.filter((t) => t._id !== task._id));

      // optional: show success
      // you can replace with a nicer toast if you have one
      alert(`Task "${title}" deleted.`);
    } catch (err) {
      console.error("Failed to delete task", err);
      alert(err?.response?.data?.message || "Failed to delete task");
    } finally {
      // clear deleting flag
      setDeleting((s) => {
        const copy = { ...s };
        delete copy[task._id];
        return copy;
      });
    }
  };

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 flex items-center gap-3">
            <span className="text-2xl">📋</span>
            <span>Admin Tasks</span>
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            All assigned tasks and quick actions.
          </p>
        </div>

        {/* Actions: desktop */}
        <div className="hidden md:flex items-center gap-3">
          <NotificationBell />

          <Link
            to="/admin/create-task"
            className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-white font-medium hover:bg-indigo-700 transition"
            aria-label="Create Task"
            role="button"
          >
            + Create Task
            <span className="text-indigo-200">→</span>
          </Link>

          <Link
            to="/admin/add-user"
            className="inline-flex items-center gap-2 rounded-md bg-green-600 px-4 py-2 text-white font-medium hover:bg-green-700 transition"
            aria-label="Add User"
            role="button"
          >
            + Add User
            <span className="text-green-200">→</span>
          </Link>

          <div className="flex items-center gap-3 px-3 py-1 rounded-md bg-gray-100">
            <div className="text-sm font-medium">
              {user?.firstname} {user?.lastname}
            </div>
            <div className="text-xs text-gray-500">{user?.role}</div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1 text-sm text-red-600 border border-red-600 rounded hover:bg-red-600 hover:text-white transition"
          >
            Logout
          </button>
        </div>

        {/* Actions: mobile (compact) */}
        <div className="flex md:hidden items-center gap-2 justify-end">
          <NotificationBell />

          <div className="relative">
            <button
              onClick={() => setActionsOpen((s) => !s)}
              className="p-2 rounded-md bg-gray-100 hover:bg-gray-200"
              aria-label="Open actions"
            >
              ⋯
            </button>

            {actionsOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-40">
                <Link
                  to="/admin/create-task"
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => setActionsOpen(false)}
                >
                  Create Task
                </Link>
                <Link
                  to="/admin/add-user"
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => setActionsOpen(false)}
                >
                  Add User
                </Link>
                <div className="border-t border-gray-100" />
                <button
                  onClick={() => {
                    handleLogout();
                    setActionsOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-50"
                >
                  Logout
                </button>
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
              className="bg-white rounded-xl p-4 shadow-sm border hover:shadow-md transition flex flex-col"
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
                  <div className="text-sm font-medium text-gray-800">
                    Assigned
                  </div>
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
                    task.assignedTo.map((a) => {
                      const u = a.userId || {};
                      return (
                        <div
                          key={u._id || Math.random()}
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

              {/* Card actions: Edit navigates to edit page; Details navigates to read-only page; Delete is added */}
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
                  onClick={() => handleDelete(task)}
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
                      {/* Trash icon (inline SVG) */}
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
    </div>
  );
}
