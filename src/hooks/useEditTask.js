// src/hooks/useEditTask.js
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "../api/axios";
import { toast } from "react-hot-toast";

/**
 * useEditTask - encapsulates all logic for the Edit Task page
 * @param {string} id - task id
 */
export default function useEditTask(id) {
  const fileRef = useRef(null);

  // form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [status, setStatus] = useState("Not Started");

  // users / assignment
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState(new Set());
  const [completedMap, setCompletedMap] = useState({});
  const [selectAllChecked, setSelectAllChecked] = useState(false);
  const [search, setSearch] = useState("");

  // file management
  const [file, setFile] = useState(null);
  const [existingFileUrl, setExistingFileUrl] = useState("");
  const [removeExistingFile, setRemoveExistingFile] = useState(false);

  // page state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // helper format bytes
  const formatBytes = useCallback((bytes) => {
    if (!bytes) return "";
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const value = bytes / Math.pow(1024, i);
    return `${value.toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
  }, []);

  // load users and task
  useEffect(() => {
    let cancelled = false;
    const fetchAll = async () => {
      try {
        setLoading(true);
        setUsersLoading(true);

        const [usersRes, taskRes] = await Promise.all([
          api.get("/auth/all-user"),
          api.get(`/tasks/${id}`),
        ]);

        if (cancelled) return;

        const allUsers = usersRes.data.users || usersRes.data || [];
        setUsers(allUsers);
        setUsersLoading(false);

        const t = taskRes.data.task || taskRes.data || null;
        if (!t) throw new Error("Task not found");

        // prefill bare fields
        setTitle(t.title || "");
        setDescription(t.description || "");
        setStatus(t.status || (t.isCompleted ? "Completed" : "Not Started"));

        if (t.deadline) {
          const d = new Date(t.deadline);
          const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
          setDeadline(local);
        } else setDeadline("");

        setExistingFileUrl(t.adminFileUrl || "");
        setRemoveExistingFile(false);

        // assignedTo handling
        const assigned = Array.isArray(t.assignedTo) ? t.assignedTo : [];
        const ids = new Set();
        const completed = {};
        assigned.forEach((a) => {
          // userId may be object or string
          const uid = a?.userId?._id || a?.userId || a?.user;
          if (!uid) return;
          ids.add(String(uid));
          completed[String(uid)] = !!a.isCompleted;
        });
        setSelectedUserIds(ids);
        setCompletedMap(completed);
      } catch (err) {
        if (!cancelled) {
          console.error("useEditTask load failed", err);
          setError(
            err?.response?.data?.message || err.message || "Failed to load data"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setUsersLoading(false);
        }
      }
    };

    if (id) fetchAll();
    else setLoading(false);

    return () => {
      cancelled = true;
    };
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
  const toggleUser = useCallback(
    (uid) => {
      const s = new Set(selectedUserIds);
      if (s.has(uid)) {
        s.delete(uid);
        setCompletedMap((m) => {
          const clone = { ...m };
          delete clone[uid];
          return clone;
        });
      } else {
        s.add(uid);
        setCompletedMap((m) => ({ ...m, [uid]: !!m[uid] }));
      }
      setSelectedUserIds(s);
      setSelectAllChecked(false);
    },
    [selectedUserIds]
  );

  // toggle completion flag for assigned user
  const toggleCompletedFlag = useCallback((uid) => {
    setCompletedMap((m) => ({ ...m, [uid]: !m[uid] }));
  }, []);

  // select/unselect all filtered
  const toggleSelectAll = useCallback(() => {
    if (selectAllChecked) {
      setSelectedUserIds(new Set());
      setCompletedMap({});
      setSelectAllChecked(false);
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
  }, [filtered, selectAllChecked, selectedUserIds, completedMap]);

  // file handlers
  const onFileChange = useCallback((e) => {
    const f = e.target.files?.[0] || null;
    if (!f) return;
    const max = 10 * 1024 * 1024;
    if (f.size > max) {
      toast.error("File too large (max 10MB)");
      e.target.value = "";
      return;
    }
    setFile(f);
    setRemoveExistingFile(false);
    e.target.value = "";
  }, []);

  const removeFileLocal = useCallback(() => setFile(null), []);
  const removeExisting = useCallback(() => {
    setExistingFileUrl("");
    setRemoveExistingFile(true);
  }, []);

  // submit update (does not navigate — returns result)
  const submit = useCallback(async () => {
    setError("");
    if (!title.trim()) {
      setError("Title is required");
      throw new Error("Title required");
    }

    if (selectedUserIds.size === 0) {
      // caller should confirm; we simply proceed here
    }

    try {
      setSaving(true);
      const fd = new FormData();
      fd.append("title", title);
      fd.append("description", description);
      fd.append("status", status || "");
      if (deadline) fd.append("deadline", new Date(deadline).toISOString());
      else fd.append("deadline", ""); // backend can interpret

      const assignedArray = Array.from(selectedUserIds).map((uid) => ({
        userId: uid,
        isCompleted: !!completedMap[uid],
      }));
      fd.append("assignedTo", JSON.stringify(assignedArray));

      if (file) {
        fd.append("file", file);
      }
      if (removeExistingFile) fd.append("removeFile", "true");

      const res = await api.put(`/tasks/${id}`, fd, {
        // let browser set Content-Type with boundary
      });

      return res;
    } catch (err) {
      console.error("useEditTask submit failed", err);
      setError(
        err?.response?.data?.message || err.message || "Failed to update task"
      );
      throw err;
    } finally {
      setSaving(false);
    }
  }, [
    title,
    description,
    status,
    deadline,
    selectedUserIds,
    completedMap,
    file,
    removeExistingFile,
    id,
  ]);

  return {
    // form state
    title,
    setTitle,
    description,
    setDescription,
    deadline,
    setDeadline,
    status,
    setStatus,

    // users & assignment
    users,
    usersLoading,
    filtered,
    selectedUserIds,
    toggleUser,
    completedMap,
    toggleCompletedFlag,
    selectAllChecked,
    toggleSelectAll,
    search,
    setSearch,

    // file
    fileRef,
    file,
    onFileChange,
    removeFileLocal,
    existingFileUrl,
    removeExisting,
    formatBytes,

    // page state
    loading,
    saving,
    error,

    // actions
    submit,
  };
}
