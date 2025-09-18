// src/pages/Tasks.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import api from "../api/axios";
import NotificationBell from "../components/NotificationBell";
import useAuth from "../hooks/useAuth";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/zip",
];

export default function Tasks() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [uploading, setUploading] = useState({});
  const [selectedFiles, setSelectedFiles] = useState({});
  const fileInputRefs = useRef({});
  const mountedRef = useRef(true);

  // memoized helper to safely read user id from different shapes
  const getCurrentUserId = useCallback(
    () =>
      user?._id ||
      user?.id ||
      user?.userId ||
      (user && user?.user && user.user._id) ||
      null,
    [user]
  );

  // ------------------ Normalizer (derives per-user info from arrays) ------------------
  const normalizeTask = useCallback(
    (raw) => {
      if (!raw) return raw;

      const findKey = (obj, candidates = []) => {
        if (!obj) return undefined;
        for (const c of candidates) {
          if (c in obj) return obj[c];
        }
        // case-insensitive fallback
        const keys = Object.keys(obj);
        for (const cand of candidates) {
          const found = keys.find(
            (k) => k.toLowerCase() === cand.toLowerCase()
          );
          if (found) return obj[found];
        }
        return undefined;
      };

      const findArray = (obj, candidates = []) => {
        const v = findKey(obj, candidates);
        if (Array.isArray(v)) return v;
        return v ? (Array.isArray(v.items) ? v.items : []) : [];
      };

      const asBoolean = (val) => {
        if (typeof val === "boolean") return val;
        if (typeof val === "string") {
          const s = val.toLowerCase();
          return ["true", "1", "yes"].includes(s);
        }
        if (typeof val === "number") return val !== 0;
        return Boolean(val);
      };

      const currentUserId = getCurrentUserId();

      // arrays that may exist on the server side
      const assignedToArr =
        findArray(raw, [
          "assignedTo",
          "assigned_to",
          "assignedto",
          "assigned",
        ]) || [];
      const submissionsArr =
        findArray(raw, [
          "submissions",
          "submission",
          "submits",
          "userSubmissions",
        ]) || [];

      // find the assigned entry for current user
      const matchUserId = (val) => {
        if (!currentUserId || val === undefined || val === null) return false;
        try {
          const s1 = String(currentUserId);
          const s2 = String(val);
          if (s1 === s2) return true;
          if (typeof val === "object") {
            const cand = String(
              val._id || val.userId || (val.user && val.user._id) || ""
            );
            return cand && cand === s1;
          }
          return false;
        } catch {
          return false;
        }
      };

      const assignedEntry =
        assignedToArr.find((a) => matchUserId(a.userId || a.user || a._id)) ||
        null;

      // find submission for current user
      const submissionEntry =
        submissionsArr.find((s) => matchUserId(s.userId || s.user || s._id)) ||
        null;

      const myAssignmentStatus = assignedEntry
        ? {
            isCompleted: asBoolean(
              assignedEntry.isCompleted ??
                assignedEntry.completed ??
                assignedEntry.done
            ),
            completedAt:
              assignedEntry.completedAt ||
              assignedEntry.completed_at ||
              assignedEntry.completed ||
              null,
          }
        : null;

      const mySubmission = submissionEntry
        ? {
            fileUrl:
              submissionEntry.fileUrl ||
              submissionEntry.file_url ||
              submissionEntry.url ||
              null,
            submittedAt:
              submissionEntry.submittedAt ||
              submissionEntry.submitted_at ||
              submissionEntry.createdAt ||
              submissionEntry.created_at ||
              null,
          }
        : null;

      // top-level completed (global) from several possible keys
      const topLevelCompleted = asBoolean(
        findKey(raw, [
          "isCompleted",
          "iscompleted",
          "is_completed",
          "completed",
          "done",
        ])
      );

      // admin file link variants
      const adminFileUrl =
        findKey(raw, [
          "adminFileUrl",
          "admin_file_url",
          "adminfileurl",
          "adminFile",
          "admin_file",
        ]) || null;

      const normalized = {
        // keep original fields so nothing breaks unexpectedly
        ...raw,
        adminFileUrl,
        myAssignmentStatus,
        mySubmission,
        isCompleted:
          Boolean(myAssignmentStatus?.isCompleted) ||
          Boolean(topLevelCompleted),
      };

      return normalized;
    },
    [getCurrentUserId]
  );
  // -------------------------------------------------------------------------------

  // fetchTasks accepts optional AbortSignal
  const fetchTasks = useCallback(
    async (signal = undefined) => {
      try {
        const opts = signal ? { signal } : {};
        // cache-buster to avoid stale caches after mutation
        const res = await api.get(`/tasks/me?_=${Date.now()}`, opts);
        if (!mountedRef.current) return;
        const serverTasks = res?.data?.tasks || [];
        const normalized = serverTasks.map(normalizeTask);
        setTasks(normalized);
      } catch (err) {
        if (err?.name === "CanceledError" || err?.name === "AbortError") return;
        console.error("❌ Error fetching tasks:", err);
      }
    },
    [normalizeTask] // now correct: fetchTasks depends on normalized helper
  );

  useEffect(() => {
    mountedRef.current = true;
    const controller = new AbortController();
    fetchTasks(controller.signal);
    return () => {
      mountedRef.current = false;
      controller.abort();
    };
  }, [fetchTasks]);

  const handleFileChange = (taskId, file) => {
    if (!file) {
      setSelectedFiles((p) => ({ ...p, [taskId]: null }));
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      alert(
        `File too large. Max allowed size is ${Math.round(
          MAX_FILE_BYTES / (1024 * 1024)
        )} MB.`
      );
      if (fileInputRefs.current[taskId])
        fileInputRefs.current[taskId].value = "";
      setSelectedFiles((p) => ({ ...p, [taskId]: null }));
      return;
    }

    if (ALLOWED_TYPES.length && !ALLOWED_TYPES.includes(file.type)) {
      alert("File type not allowed. Allowed types: PDF, PNG, JPEG, ZIP.");
      if (fileInputRefs.current[taskId])
        fileInputRefs.current[taskId].value = "";
      setSelectedFiles((p) => ({ ...p, [taskId]: null }));
      return;
    }

    setSelectedFiles((prev) => ({ ...prev, [taskId]: file }));
  };

  const submitFile = async (taskId) => {
    const file = selectedFiles[taskId];
    if (!file) return alert("Select a file first");

    setUploading((prev) => ({ ...prev, [taskId]: { progress: 0 } }));

    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await api.post(`/tasks/${taskId}/submit`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          // some environments don't provide total; guard it
          if (!progressEvent?.total) return;
          const percent = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploading((prev) => ({
            ...prev,
            [taskId]: { progress: percent },
          }));
        },
      });

      // If server returned updated task, normalize and merge it into local tasks immediately.
      if (res?.data?.task) {
        const normalizedTask = normalizeTask(res.data.task);
        setTasks((prev) =>
          prev.map((t) =>
            t._id === normalizedTask._id ? { ...t, ...normalizedTask } : t
          )
        );
      } else {
        // fallback: re-fetch authoritative list
        await fetchTasks();
      }

      // clear selected file UI
      setSelectedFiles((prev) => ({ ...prev, [taskId]: null }));
      if (fileInputRefs.current[taskId])
        fileInputRefs.current[taskId].value = "";

      alert("✅ File submitted successfully!");
    } catch (err) {
      console.error("❌ Error submitting file:", err);
      alert(err?.response?.data?.message || "Failed to submit file");
    } finally {
      setUploading((prev) => {
        const copy = { ...prev };
        delete copy[taskId];
        return copy;
      });
    }
  };

  const handleLogout = () => logout();

  const formatDateTime = (iso) => {
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return "—";
      return d.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };

  return (
    <div className="min-h-[calc(100vh-6rem)] bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6 gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-800">📚 My Tasks</h2>
            <p className="text-sm text-gray-500">
              All your assigned tasks and quick actions.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-700 hidden sm:block">
              {user?.firstname} {user?.lastname}
            </div>
            <NotificationBell />
            <button
              onClick={handleLogout}
              type="button"
              className="px-3 py-1 text-sm text-red-600 border border-red-600 rounded hover:bg-red-600 hover:text-white transition"
            >
              Logout
            </button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-md p-12 text-center">
            <svg
              className="mx-auto mb-4 h-12 w-12 text-indigo-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 12h6M9 16h6M9 8h6M3 21h18"
              />
            </svg>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              No tasks yet
            </h3>
            <p className="text-sm text-gray-500">
              You're all caught up — check back later or contact your
              instructor.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tasks.map((t) => {
              const isCompleted =
                Boolean(t.myAssignmentStatus?.isCompleted) ||
                Boolean(t.isCompleted);
              const showUpload = !isCompleted;
              const isUploading = !!uploading[t._id];
              const progress = uploading[t._id]?.progress ?? 0;
              const selected = selectedFiles[t._id];

              const submissionUrl = t.mySubmission?.fileUrl || null;
              const submittedAt =
                t.myAssignmentStatus?.completedAt ||
                t.mySubmission?.submittedAt ||
                null;

              return (
                <article
                  key={t._id}
                  className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition relative"
                  aria-labelledby={`task-title-${t._id}`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <h3
                      id={`task-title-${t._id}`}
                      className="text-lg font-semibold text-gray-900"
                    >
                      {t.title}
                    </h3>

                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${
                        isCompleted
                          ? "bg-green-100 text-green-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {isCompleted ? "Submitted" : "Pending"}
                    </span>
                  </div>

                  <p className="text-gray-700 mb-3 text-sm">{t.description}</p>

                  <p className="text-xs text-gray-500 mb-4">
                    ⏳ Deadline: {formatDateTime(t.deadline)}
                  </p>

                  {t.adminFileUrl && (
                    <a
                      href={t.adminFileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block mb-4 px-3 py-1.5 bg-blue-50 text-blue-600 text-sm rounded-lg hover:bg-blue-100"
                    >
                      📄 View Assignment File
                    </a>
                  )}

                  {showUpload ? (
                    <div className="flex flex-col gap-2 mt-3">
                      <label className="text-xs text-gray-600">
                        Upload submission
                      </label>
                      <input
                        ref={(el) => (fileInputRefs.current[t._id] = el)}
                        type="file"
                        accept={ALLOWED_TYPES.join(",")}
                        onChange={(e) =>
                          handleFileChange(t._id, e.target.files?.[0])
                        }
                        className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 p-2 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
                        aria-label={`File input for task ${t.title}`}
                      />

                      {selected && (
                        <div className="text-sm text-gray-700">
                          Selected:{" "}
                          <span className="font-medium">{selected.name}</span>{" "}
                          <span className="text-xs text-gray-400">
                            ({Math.round(selected.size / 1024)} KB)
                          </span>
                        </div>
                      )}

                      {isUploading && (
                        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                          <div
                            className="h-full transition-all"
                            style={{ width: `${progress}%` }}
                            aria-valuenow={progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            role="progressbar"
                          />
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => submitFile(t._id)}
                          disabled={isUploading || !selected}
                          className={`px-4 py-2 rounded-md text-white font-medium transition ${
                            isUploading || !selected
                              ? "bg-gray-400 cursor-not-allowed"
                              : "bg-indigo-600 hover:bg-indigo-700"
                          }`}
                        >
                          {isUploading ? `Uploading (${progress}%)` : "Submit"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4">
                      <div className="inline-flex items-center gap-3 px-3 py-2 rounded-2xl bg-green-50 text-green-800 shadow-sm">
                        <span className="text-base">✅</span>
                        <div className="flex flex-col">
                          <span className="font-medium text-sm">Submitted</span>
                          <div className="text-xs text-green-700/75">
                            {submittedAt
                              ? `Submitted: ${formatDateTime(submittedAt)}`
                              : "Submission received"}
                          </div>
                        </div>
                      </div>

                      {submissionUrl && (
                        <a
                          href={submissionUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 block text-sm text-blue-600 hover:underline"
                        >
                          🔗 View your submission
                        </a>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
