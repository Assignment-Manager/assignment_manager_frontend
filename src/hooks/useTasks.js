// src/hooks/useTasks.js
import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/axios";
import { toast } from "react-hot-toast";
import {
  normalizeTask,
  MAX_FILE_BYTES,
  ALLOWED_TYPES,
} from "../utils/taskUtils";

/**
 * useTasks hook provides:
 * - tasks: normalized tasks list
 * - loading: boolean
 * - uploading: object per-task upload progress
 * - selectedFiles: object for storing selected File per task
 * - fileInputRefs: ref map for clearing inputs
 * - fetchTasks: function to re-fetch (optional)
 * - handleFileChange: choose file for task
 * - submitFile: submit file for task
 */
export default function useTasks(user) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState({});
  const [selectedFiles, setSelectedFiles] = useState({});
  const fileInputRefs = useRef({});
  const mountedRef = useRef(false);

  const getCurrentUserId = useCallback(
    () =>
      user?._id ||
      user?.id ||
      user?.userId ||
      (user && user?.user && user.user._id) ||
      null,
    [user]
  );

  const fetchTasks = useCallback(
    async (signal = undefined) => {
      try {
        const res = await api.get("/tasks/me", {
          ...(signal ? { signal } : {}),
          params: { _: Date.now() },
        });
        if (!mountedRef.current) return;
        const serverTasks = res?.data?.tasks || [];
        const normalized = serverTasks.map((r) =>
          normalizeTask(r, getCurrentUserId())
        );
        setTasks(normalized);
      } catch (err) {
        const isCanceled =
          err?.code === "ERR_CANCELED" ||
          err?.name === "CanceledError" ||
          err?.name === "AbortError";
        if (isCanceled) return;
        console.error("fetchTasks error", err);
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    },
    [getCurrentUserId]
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
      toast.error(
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
      toast.error("File type not allowed. Allowed: PDF, PNG, JPEG, ZIP.");
      if (fileInputRefs.current[taskId])
        fileInputRefs.current[taskId].value = "";
      setSelectedFiles((p) => ({ ...p, [taskId]: null }));
      return;
    }

    setSelectedFiles((prev) => ({ ...prev, [taskId]: file }));
  };

  const submitFile = async (taskId) => {
    const file = selectedFiles[taskId];
    if (!file) return toast.error("Select a file first");

    setUploading((prev) => ({ ...prev, [taskId]: { progress: 0 } }));

    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await api.post(`/tasks/${taskId}/submit`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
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

      if (res?.data?.task) {
        const normalizedTask = normalizeTask(res.data.task, getCurrentUserId());
        setTasks((prev) =>
          prev.map((t) =>
            t._id === normalizedTask._id ? { ...t, ...normalizedTask } : t
          )
        );
      } else {
        await fetchTasks();
      }

      setSelectedFiles((prev) => ({ ...prev, [taskId]: null }));
      if (fileInputRefs.current[taskId])
        fileInputRefs.current[taskId].value = "";
      toast.success("File submitted successfully!");
    } catch (err) {
      console.error("submitFile error", err);
      toast.error(err?.response?.data?.message || "Failed to submit file");
    } finally {
      setUploading((prev) => {
        const copy = { ...prev };
        delete copy[taskId];
        return copy;
      });
    }
  };

  return {
    tasks,
    loading,
    uploading,
    selectedFiles,
    fileInputRefs,
    fetchTasks,
    handleFileChange,
    submitFile,
    setTasks,
  };
}
