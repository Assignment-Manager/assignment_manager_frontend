import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import useAuth from "../hooks/useAuth";

export default function CreateTask() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]); // always try to keep this an array
  const [usersLoading, setUsersLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState(new Set());
  const [file, setFile] = useState(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [selectAllChecked, setSelectAllChecked] = useState(false);

  const fileRef = useRef(null);

  // Fetch users on mount
  // inside CreateTask useEffect -> replace fetchUsers with this:
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setUsersLoading(true);

        const token = localStorage.getItem("token"); // or however you store it
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        // const res = await api.get("/auth/all-user", { headers, withCredentials: true });
        const res = await api.get("/auth/all-user", { headers });
        console.log("fetchUsers: axios response:", {
          status: res.status,
          data: res.data,
          headers: res.headers,
        });

        // Try to parse common shapes: { users: [...] } or direct array
        let payload = [];
        if (Array.isArray(res.data?.users)) payload = res.data.users;
        else if (Array.isArray(res.data)) payload = res.data;
        else if (Array.isArray(res.data?.data)) payload = res.data.data; // defensive

        // Fallback: if server returned an object with one user (not array), push it
        if (
          !Array.isArray(payload) &&
          res.data &&
          typeof res.data === "object"
        ) {
          // nothing to do
        }

        if (!Array.isArray(payload)) {
          console.warn(
            "fetchUsers: response did not contain expected array, raw:",
            res.data
          );
          setUsers([]);
        } else {
          setUsers(payload);
        }
      } catch (err) {
        // More verbose logging for debugging
        console.error("fetchUsers failed:", err);

        // If axios error, print its response
        if (err?.response) {
          console.error("fetchUsers axios error response:", {
            status: err.response.status,
            data: err.response.data,
            headers: err.response.headers,
          });
          // show user-facing message
          alert(
            `Failed loading users: ${err.response.status} ${
              err.response.data?.message || ""
            }`
          );
        } else if (err?.request) {
          console.error(
            "fetchUsers no response (possible CORS / network):",
            err.request
          );
          alert(
            "Failed loading users: no response from server (CORS / network?)"
          );
        } else {
          alert("Failed loading users: " + (err.message || String(err)));
        }

        setUsers([]); // keep state as array
      } finally {
        setUsersLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // filter users by search — ensure `users` is treated as an array
  const filtered = useMemo(() => {
    const u = Array.isArray(users) ? users : [];
    const q = (search || "").trim().toLowerCase();
    if (!q) return u;
    return u.filter((uitem) =>
      `${uitem.firstname || ""} ${uitem.lastname || ""} ${uitem.email || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [users, search]);

  // toggle single user (use functional setter for safety)
  const toggleUser = (id) => {
    setSelectedUserIds((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });
    setSelectAllChecked(false);
  };

  // select/unselect all filtered users
  const toggleSelectAll = () => {
    setSelectedUserIds((prev) => {
      if (selectAllChecked) {
        setSelectAllChecked(false);
        return new Set();
      } else {
        const ids = new Set(prev);
        filtered.forEach((u) => ids.add(u._id || u.id));
        setSelectAllChecked(true);
        return ids;
      }
    });
  };

  // file handlers (single file)
  const onFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    if (!f) return;
    const max = 10 * 1024 * 1024;
    if (f.size > max) return alert("File too large (max 10MB)");
    setFile(f);
    e.target.value = "";
  };

  const removeFile = () => setFile(null);

  // create task
  const submit = async (e) => {
    e?.preventDefault?.();
    if (!title.trim()) return alert("Title required");
    if (selectedUserIds.size === 0) return alert("Select at least one user");

    try {
      setCreating(true);
      const fd = new FormData();
      fd.append("title", title);
      fd.append("description", description);
      if (deadline) fd.append("deadline", new Date(deadline).toISOString());
      if (file) fd.append("file", file);

      // Append assignedTo as a single JSON string (most robust for multipart parsing)
      const assignedArray = Array.from(selectedUserIds);
      fd.append("assignedTo", JSON.stringify(assignedArray));

      await api.post("/tasks", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      alert("Task created");
      navigate("/admin/tasks");
    } catch (err) {
      console.error("Create task error", err);
      alert(err?.response?.data?.message || "Failed to create task");
    } finally {
      setCreating(false);
    }
  };

  // helper to format file size
  const formatBytes = (bytes) => {
    if (!bytes) return "";
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const value = bytes / Math.pow(1024, i);
    return `${value.toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
  };

  // debug mounts/unmounts
  useEffect(() => {
    console.debug("CreateTask mounted, user:", user);
    return () => console.debug("CreateTask unmounted");
  }, [user]);

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 px-4 py-6">
      <div className="w-full max-w-5xl bg-white/95 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        <div className="md:flex h-full">
          {/* Left panel */}
          <aside className="hidden md:flex md:w-1/3 items-center justify-center bg-indigo-600 px-6 py-8 rounded-l-3xl">
            <div className="text-center text-white px-2">
              <div className="w-20 h-20 mx-auto rounded-full bg-white/10 flex items-center justify-center mb-4">
                {/* icon */}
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
              <h3 className="text-lg font-semibold mb-1">Create Task</h3>
              <p className="text-sm text-indigo-100/90">
                Assign tasks to one or more users, add details and attach an
                optional file.
              </p>
              <div className="text-xs text-indigo-100/80 mt-4">
                Admin: {user?.firstname}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <main className="w-full md:w-2/3 p-6 flex flex-col">
            <div className="overflow-auto pr-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    New Task
                  </h2>
                  <p className="text-sm text-slate-500">
                    Fill in details and choose assignees.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate("/admin/tasks")}
                    className="inline-flex items-center gap-2 rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition"
                  >
                    Back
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
                      className="mt-1 w-full rounded-xl border px-3 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-200 ml-[3px]"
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
                    Assignment File (optional)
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
                      Choose file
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
                        ) : (
                          <div className="text-sm text-gray-500">
                            No file selected (max 10MB)
                          </div>
                        )}
                      </div>

                      {file && (
                        <button
                          type="button"
                          onClick={removeFile}
                          className="text-red-600 text-sm px-3 py-1 rounded hover:bg-red-50 ml-3"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">
                        Assign to users
                      </label>
                      <div className="text-xs text-gray-500">
                        {selectedUserIds.size} selected
                      </div>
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
                      className="flex-1 rounded-xl border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200 ml-[3px]"
                    />
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="text-indigo-600 text-sm"
                    >
                      Clear
                    </button>
                  </div>

                  <div className="max-h-40 sm:max-h-44 overflow-auto border rounded-xl bg-gray-50 p-2">
                    {usersLoading ? (
                      <div className="text-sm text-gray-500 p-2">
                        Loading users…
                      </div>
                    ) : !Array.isArray(filtered) ? (
                      <div className="text-sm text-red-500 p-2">
                        Unexpected users data — check console
                      </div>
                    ) : filtered.length === 0 ? (
                      <div className="text-sm text-gray-500 p-2">No users</div>
                    ) : (
                      filtered.map((u) => {
                        const id = u._id || u.id;
                        const checked = selectedUserIds.has(id);
                        return (
                          <label
                            key={id}
                            className="flex items-center gap-3 p-2 rounded hover:bg-white cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleUser(id)}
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
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* mobile actions moved into sticky footer */}
                <div className="sm:hidden" />
              </form>
            </div>

            <div className="mt-4 sticky bottom-0 bg-white/70 backdrop-blur-sm pt-3 -mx-6 px-6 pb-6 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row items-center gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => navigate("/admin/tasks")}
                  className="w-full sm:w-auto px-4 py-2 border rounded-xl text-sm hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  onClick={submit}
                  disabled={creating}
                  className="w-full sm:w-auto px-5 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-60"
                >
                  {creating ? "Creating..." : "Create Task"}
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
