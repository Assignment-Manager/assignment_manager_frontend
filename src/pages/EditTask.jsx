// src/pages/EditTask.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import useAuth from "../hooks/useAuth";

export default function EditTask() {
  const { user } = useAuth();
  const { id } = useParams(); // task id
  const navigate = useNavigate();

  // form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [status, setStatus] = useState("Not Started");

  // users / assignment
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  // selected user ids set
  const [selectedUserIds, setSelectedUserIds] = useState(new Set());
  // track per-user isCompleted state: { [userId]: boolean }
  const [completedMap, setCompletedMap] = useState({});
  const [selectAllChecked, setSelectAllChecked] = useState(false);
  const [search, setSearch] = useState("");

  // file
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [existingFileUrl, setExistingFileUrl] = useState("");
  const [removeExistingFile, setRemoveExistingFile] = useState(false);

  // loading / saving
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // fetch users and task
  useEffect(() => {
    const fetchAll = async () => {
      try {
        setLoading(true);

        // fetch users
        setUsersLoading(true);
        const usersRes = await api.get("/auth/all-user");
        const allUsers = usersRes.data.users || usersRes.data || [];
        setUsers(allUsers);
        setUsersLoading(false);

        // fetch task
        const res = await api.get(`/tasks/${id}`);
        const t = res.data.task || res.data || null;
        if (!t) throw new Error("Task not found");

        // prefill fields
        setTitle(t.title || "");
        setDescription(t.description || "");
        setStatus(t.status || (t.isCompleted ? "Completed" : "Not Started"));

        if (t.deadline) {
          const d = new Date(t.deadline);
          const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
          setDeadline(local);
        } else {
          setDeadline("");
        }

        // existing file url
        setExistingFileUrl(t.adminFileUrl || "");
        setRemoveExistingFile(false);

        // assignedTo may be array of { userId, isCompleted, completedAt }.
        // userId might be populated object or string.
        const assigned = Array.isArray(t.assignedTo) ? t.assignedTo : [];
        const ids = new Set();
        const completed = {};
        assigned.forEach((a) => {
          const uid = a?.userId?._id || a?.userId || a?.user;
          if (!uid) return;
          ids.add(String(uid));
          completed[String(uid)] = !!a.isCompleted;
        });
        setSelectedUserIds(ids);
        setCompletedMap(completed);

        // if all filtered users are selected, set selectAllChecked accordingly later when filtered changes
      } catch (err) {
        console.error("Failed to load edit page data", err);
        setError(
          err?.response?.data?.message || err.message || "Failed to load data"
        );
      } finally {
        setLoading(false);
        setUsersLoading(false);
      }
    };

    fetchAll();
  }, [id]);

  // filtered users by search
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      `${u.firstname || ""} ${u.lastname || ""} ${u.email || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [users, search]);

  // toggle user selection
  const toggleUser = (id) => {
    const s = new Set(selectedUserIds);
    if (s.has(id)) {
      s.delete(id);
      // optionally remove completedMap entry
      setCompletedMap((m) => {
        const clone = { ...m };
        delete clone[id];
        return clone;
      });
    } else {
      s.add(id);
      setCompletedMap((m) => ({ ...m, [id]: false }));
    }
    setSelectedUserIds(s);
    setSelectAllChecked(false);
  };

  // toggle completion flag for assigned user
  const toggleCompletedFlag = (id) => {
    setCompletedMap((m) => ({ ...m, [id]: !m[id] }));
  };

  // select / unselect all filtered users
  const toggleSelectAll = () => {
    if (selectAllChecked) {
      setSelectedUserIds(new Set());
      setSelectAllChecked(false);
      setCompletedMap({});
    } else {
      const ids = new Set(selectedUserIds);
      const comp = { ...completedMap };
      filtered.forEach((u) => {
        const uid = u._id || u.id;
        ids.add(uid);
        if (comp[uid] === undefined) comp[uid] = false;
      });
      setSelectedUserIds(ids);
      setCompletedMap(comp);
      setSelectAllChecked(true);
    }
  };

  // file handlers
  const onFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    if (!f) return;
    const max = 10 * 1024 * 1024;
    if (f.size > max) {
      alert("File too large (max 10MB)");
      return;
    }
    setFile(f);
    // if selecting a new file, we won't remove existing file automatically (but backend should replace it)
    setRemoveExistingFile(false);
    e.target.value = "";
  };

  const removeFileLocal = () => {
    setFile(null);
  };

  const removeExisting = () => {
    setExistingFileUrl("");
    setRemoveExistingFile(true);
  };

  // helper format bytes
  const formatBytes = (bytes) => {
    if (!bytes) return "";
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const value = bytes / Math.pow(1024, i);
    return `${value.toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
  };

  // submit handler
  const submit = async (e) => {
    e?.preventDefault?.();
    setError("");

    if (!title.trim()) {
      setError("Title is required");
      return;
    }

    if (selectedUserIds.size === 0) {
      if (!confirm("You are about to unassign all users. Continue?")) return;
    }

    try {
      setSaving(true);
      const fd = new FormData();
      fd.append("title", title);
      fd.append("description", description);
      fd.append("status", status);
      if (deadline) fd.append("deadline", new Date(deadline).toISOString());
      else fd.append("deadline", ""); // let backend handle empty -> null

      // assignedTo: array of { userId, isCompleted }
      const assignedArray = Array.from(selectedUserIds).map((uid) => ({
        userId: uid,
        isCompleted: !!completedMap[uid],
      }));
      fd.append("assignedTo", JSON.stringify(assignedArray));

      // file handling: if choosing a new file, append as 'file' (upload.single('file') expects 'file')
      if (file) {
        fd.append("file", file);
      }

      // signal removal of existing file
      if (removeExistingFile) {
        fd.append("removeFile", "true");
      }

      // PUT to /tasks/:id with multipart/form-data (backend uses upload.single('file'))
      await api.put(`/tasks/${id}`, fd, {
        headers: {
          // Let browser set Content-Type with boundary automatically.
        },
      });

      alert("Task updated");
      navigate("/admin/tasks");
    } catch (err) {
      console.error("Update failed", err);
      setError(err?.response?.data?.message || "Failed to update task");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <div className="text-gray-600">Loading task…</div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4 py-6">
      <div className="w-full max-w-5xl bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        <div className="md:flex h-full">
          {/* left panel (info) */}
          <aside className="hidden md:flex md:w-1/3 items-center justify-center bg-indigo-600 px-6 py-8 rounded-l-3xl">
            <div className="text-center text-white px-2">
              <div className="w-20 h-20 mx-auto rounded-full bg-white/10 flex items-center justify-center mb-4">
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

              <h3 className="text-lg font-semibold mb-1">Edit Task</h3>
              <p className="text-sm text-indigo-100/90">
                Update details, manage assignees, and replace or remove the
                assignment file.
              </p>
              <div className="text-xs text-indigo-100/80 mt-4">
                Admin: {user?.firstname}
              </div>
            </div>
          </aside>

          {/* main form */}
          <main className="w-full md:w-2/3 p-6 flex flex-col">
            <div className="overflow-auto pr-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    Edit Task
                  </h2>
                  <p className="text-sm text-slate-500">
                    Make changes and update assignments.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate("/admin/tasks")}
                    className="inline-flex items-center gap-2 rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition"
                  >
                    ← Back
                  </button>

                  <div className="text-xs text-gray-500 hidden sm:block">
                    Admin: {user?.firstname}
                  </div>
                </div>
              </div>

              <form onSubmit={submit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Title
                    </label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      placeholder="Enter task title"
                      className="mt-1 w-full rounded-xl border px-3 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700">
                      Deadline
                    </label>
                    <input
                      type="datetime-local"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="mt-1 w-full rounded-xl border px-3 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Description
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={5}
                    className="mt-1 w-full rounded-xl border px-3 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    placeholder="Optional description or instructions"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Assignment File
                  </label>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <input
                      ref={fileRef}
                      type="file"
                      className="hidden"
                      onChange={onFileChange}
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-white text-sm hover:bg-indigo-700 transition"
                    >
                      {file ? "Change file" : "Choose file"}
                    </button>

                    <div className="flex-1 bg-gray-50 border rounded-xl px-3 py-2 w-full flex items-center justify-between">
                      <div className="min-w-0">
                        {file ? (
                          <>
                            <div className="text-sm font-medium truncate">
                              {file.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {formatBytes(file.size)} •{" "}
                              {file.type || "unknown"}
                            </div>
                          </>
                        ) : existingFileUrl ? (
                          <>
                            <div className="text-sm font-medium truncate">
                              {existingFileUrl.split("/").pop()}
                            </div>
                            <div className="text-xs text-gray-500">
                              Uploaded file on record
                            </div>
                          </>
                        ) : (
                          <div className="text-sm text-gray-500">
                            No file selected (max 10MB)
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {file && (
                          <button
                            type="button"
                            onClick={removeFileLocal}
                            className="text-red-600 text-sm px-3 py-1 rounded hover:bg-red-50"
                          >
                            Remove
                          </button>
                        )}

                        {existingFileUrl && !file && (
                          <button
                            type="button"
                            onClick={removeExisting}
                            className="text-red-600 text-sm px-3 py-1 rounded hover:bg-red-50"
                          >
                            Remove existing
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                {/* assign controls */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">
                        Assign to users
                      </label>
                    </div>

                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectAllChecked}
                          onChange={toggleSelectAll}
                        />
                        <span>Select all (filtered)</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-2 mb-3">
                    <input
                      placeholder="Search users..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="flex-1 rounded-xl border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="text-indigo-600 text-sm"
                    >
                      Clear
                    </button>
                  </div>

                  <div className="max-h-44 sm:max-h-60 overflow-auto border rounded-xl bg-gray-50 p-2">
                    {usersLoading ? (
                      <div className="text-sm text-gray-500 p-2">
                        Loading users…
                      </div>
                    ) : filtered.length === 0 ? (
                      <div className="text-sm text-gray-500 p-2">No users</div>
                    ) : (
                      filtered.map((u) => {
                        const uid = u._id || u.id;
                        const checked = selectedUserIds.has(uid);
                        const isCompleted = !!completedMap[uid];
                        return (
                          <label
                            key={uid}
                            className="flex items-center gap-3 p-2 rounded hover:bg-white cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleUser(uid)}
                              className="h-4 w-4"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium truncate">
                                {u.firstname} {u.lastname}
                              </div>
                              <div className="text-xs text-gray-500 truncate">
                                {u.email}
                              </div>
                            </div>

                            {/* completion toggle */}
                            <div className="flex items-center gap-2">
                              <label className="inline-flex items-center gap-1 text-xs">
                                <input
                                  type="checkbox"
                                  checked={isCompleted}
                                  onChange={() => toggleCompletedFlag(uid)}
                                  className="h-4 w-4"
                                />
                                <span className="text-gray-600">Done</span>
                              </label>
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {error && <div className="text-sm text-red-600">{error}</div>}
              </form>
            </div>

            {/* sticky footer actions */}
            <div className="mt-4 sticky bottom-0 bg-white/70 backdrop-blur-sm pt-3 -mx-6 px-6 pb-6 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row items-center gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => navigate("/admin/tasks")}
                  className="w-full sm:w-auto px-4 py-2 border rounded-xl text-sm hover:bg-gray-50"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  onClick={submit}
                  disabled={saving}
                  className="w-full sm:w-auto px-5 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>

            <div className="mt-3 text-center text-xs text-slate-400">
              © {new Date().getFullYear()} Assignment Manager
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
