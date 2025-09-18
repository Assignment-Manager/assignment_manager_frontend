// src/pages/TaskDetails.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import useAuth from "../hooks/useAuth";

function fmt(date) {
  if (!date) return "";
  try {
    return new Date(date).toLocaleString();
  } catch {
    return String(date);
  }
}

export default function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  useAuth();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // helpers (defined before hooks/returns)
  const resolveUser = (uOrId) => {
    if (!uOrId)
      return { id: String(uOrId || ""), name: String(uOrId || "").slice(0, 8) };
    if (typeof uOrId === "string")
      return { id: uOrId, name: uOrId.slice(0, 8) };
    const uid = uOrId._id || uOrId.id || "";
    const name = uOrId.firstname
      ? `${uOrId.firstname} ${uOrId.lastname || ""}`
      : uOrId.email || uid.slice(0, 8);
    return { id: String(uid), name };
  };

  // fetch the task
  useEffect(() => {
    let cancelled = false;
    const fetchTask = async () => {
      setError("");
      try {
        setLoading(true);
        const res = await api.get(`/tasks/${id}`);
        const t = res.data.task || res.data || null;
        if (!t) throw new Error("Task not found");

        const assigned = Array.isArray(t.assignedTo) ? t.assignedTo : [];
        const completedCount = assigned.filter((a) => !!a.isCompleted).length;
        const totalAssigned = assigned.length;
        const progress = totalAssigned
          ? Math.round((completedCount / totalAssigned) * 100)
          : 0;

        if (!cancelled)
          setTask({ ...t, completedCount, totalAssigned, progress });
      } catch (err) {
        console.error("Failed to load task", err);
        if (!cancelled)
          setError(
            err?.response?.data?.message || err.message || "Failed to load task"
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchTask();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // compute stable arrays with useMemo — hook is called unconditionally (always before returns)
  const assignedTo = useMemo(() => task?.assignedTo || [], [task]);
  const submissions = useMemo(() => task?.submissions || [], [task]);

  const openFile = (url) => {
    if (!url) return;
    window.open(url, "_blank");
  };

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="text-gray-600">Loading task details…</div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="text-red-600 mb-4">{error || "Task not found"}</div>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 bg-gray-100 rounded"
        >
          Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-gradient-to-b from-slate-50 to-slate-100 p-6">
      <div className="max-w-6xl mx-auto bg-white rounded-2xl shadow p-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
          <div className="flex-1">
            <h1 className="text-2xl font-semibold text-slate-800">
              {task.title}
            </h1>
            <p className="text-sm text-slate-500 mt-2">{task.description}</p>

            <div className="flex flex-wrap items-center gap-3 mt-4 text-xs text-gray-500">
              <div>Created: {fmt(task.createdAt)}</div>
              {task.deadline && <div>• Deadline: {fmt(task.deadline)}</div>}
              <div className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs">
                {task.progress}% complete
              </div>
              <div
                className={`px-2 py-0.5 rounded-full text-xs ${
                  task.isCompleted
                    ? "bg-green-100 text-green-800"
                    : "bg-yellow-100 text-yellow-800"
                }`}
              >
                {task.isCompleted ? "Completed" : "Active"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/tasks"
              className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 transition"
            >
              ← Back to list
            </Link>

            <Link
              to={`/admin/tasks/${id}/edit`}
              className="inline-flex items-center gap-2 rounded-md bg-yellow-500 px-3 py-1.5 text-sm text-white hover:bg-yellow-600 transition"
            >
              Edit
            </Link>
          </div>
        </div>

        {/* Assignment file */}
        <section className="mb-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-slate-700">
              Assignment file
            </h3>
            <div className="text-xs text-gray-500">
              {task.adminFileUrl ? "File attached" : "No file"}
            </div>
          </div>

          <div className="mt-3">
            {task.adminFileUrl ? (
              <div className="flex items-center gap-3">
                <div className="text-sm text-gray-700 break-all">
                  {task.adminFileUrl.split("/").pop()}
                </div>
                <div className="ml-auto flex gap-2">
                  <button
                    onClick={() => openFile(task.adminFileUrl)}
                    className="px-3 py-1 rounded-md bg-indigo-600 text-white text-sm hover:bg-indigo-700"
                  >
                    Download
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-sm text-gray-500">
                No assignment file provided.
              </div>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Assigned users (read-only) */}
          <section className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-slate-700">
                Assigned users
              </h4>
              <div className="text-xs text-gray-500">
                {assignedTo.length} users
              </div>
            </div>

            <div className="space-y-3 max-h-[28rem] overflow-y-auto">
              {assignedTo.length === 0 ? (
                <div className="text-sm text-gray-500">No users assigned</div>
              ) : (
                assignedTo.map((a, idx) => {
                  const { id: uid, name } = resolveUser(a.userId || a.userId);
                  return (
                    <div
                      key={`${uid}-${idx}`}
                      className="flex items-center gap-3 p-3 bg-white rounded border"
                    >
                      <div className="h-10 w-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-semibold text-sm">
                        {name.charAt(0).toUpperCase()}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {a.isCompleted
                            ? `Completed at ${fmt(a.completedAt)}`
                            : "Not completed"}
                        </div>
                      </div>

                      <div className="flex-shrink-0">
                        <span
                          className={`px-3 py-1 text-sm rounded ${
                            a.isCompleted
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {a.isCompleted ? "Done" : "Pending"}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Submissions */}
          <section className="bg-gray-50 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-slate-700">
                Submissions
              </h4>
              <div className="text-xs text-gray-500">{submissions.length}</div>
            </div>

            <div className="space-y-3 max-h-[28rem] overflow-y-auto">
              {submissions.length === 0 ? (
                <div className="text-sm text-gray-500">No submissions yet</div>
              ) : (
                submissions.map((s, ix) => {
                  const { id: uid, name } = resolveUser(s.userId || s.userId);
                  return (
                    <div
                      key={`${uid}-${ix}`}
                      className="flex items-center gap-3 p-3 bg-white rounded border"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {s.fileUrl ? s.fileUrl.split("/").pop() : "No file"} •{" "}
                          {fmt(s.submittedAt)}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        {s.fileUrl && (
                          <button
                            onClick={() => openFile(s.fileUrl)}
                            className="px-3 py-1 rounded bg-indigo-600 text-white text-sm hover:bg-indigo-700"
                          >
                            Download
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <div className="mt-6 text-xs text-gray-400 text-center">
          © {new Date().getFullYear()} Assignment Manager
        </div>
      </div>
    </div>
  );
}
