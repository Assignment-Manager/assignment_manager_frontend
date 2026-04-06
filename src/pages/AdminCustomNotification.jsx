import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import authService from "../api/services/auth.service";
import taskService from "../api/services/task.service";
import notificationService from "../api/services/notification.service";
import useAuth from "../hooks/useAuth";
import ConfirmModal from "../components/ConfirmModal";
import { toast } from "react-hot-toast";

/**
 * AdminCustomNotification (updated styling)
 * - User & Task cards have equal size and alignment
 * - Show max 2 items visible; additional items scroll inside the box
 * - Scrollbars are hidden for a clean look
 * - Users show: Fullname (line1) and email (line2)
 * - Tasks show: Title (line1) and description (line2)
 */
export default function AdminCustomNotification() {
  useAuth();
  const navigate = useNavigate();

  // users
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [usersErr, setUsersErr] = useState("");

  // tasks
  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [tasksErr, setTasksErr] = useState("");

  // form
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("custom");

  // selections
  const [selectAll, setSelectAll] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState(new Set());
  const [selectedTaskIds, setSelectedTaskIds] = useState(new Set());

  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, text: "", payload: null });

  // visual constants
  // cardHeight: fixed card height for both user & task
  // listHeight: enough to show ~1 card
  const CARD_HEIGHT = "h-16"; // adjusted for two lines
  const LIST_MAX_HEIGHT = "max-h-20"; // adjusted to show one item

  // hide-scrollbars styles inserted locally
  const HiddenScrollbarStyles = () => (
    <style>{`
      /* hide scrollbar - works for webkit and firefox */
      .hide-scrollbar {
        -ms-overflow-style: none; /* IE and Edge */
        scrollbar-width: none; /* Firefox */
      }
      .hide-scrollbar::-webkit-scrollbar {
        display: none; /* Chrome, Safari, Opera */
      }
    `}</style>
  );

  // load users
  useEffect(() => {
    let mounted = true;
    const loadUsers = async () => {
      try {
        setLoadingUsers(true);
        setUsersErr("");
        const data = await authService.getAllUsers();
        if (!mounted) return;
        setUsers(data?.users ?? []);
      } catch (err) {
        console.error("Failed to load users", err);
        setUsersErr(err?.response?.data?.message || "Failed to load users");
        setUsers([]);
      } finally {
        if (mounted) setLoadingUsers(false);
      }
    };
    loadUsers();
    return () => {
      mounted = false;
    };
  }, []);

  // load tasks
  useEffect(() => {
    let mounted = true;
    const loadTasks = async () => {
      try {
        setLoadingTasks(true);
        setTasksErr("");
        const data = await taskService.getAllTasks();
        if (!mounted) return;
        setTasks(data?.tasks ?? []);
      } catch (err) {
        console.error("Failed to load tasks", err);
        setTasksErr(err?.response?.data?.message || "Failed to load tasks");
        setTasks([]);
      } finally {
        if (mounted) setLoadingTasks(false);
      }
    };
    loadTasks();
    return () => {
      mounted = false;
    };
  }, []);

  // handle selectAll toggling
  useEffect(() => {
    if (selectAll) {
      setSelectedUserIds(new Set(users.map((u) => u._id)));
    } else {
      setSelectedUserIds(new Set());
    }
  }, [selectAll, users]);

  const toggleUser = (id) =>
    setSelectedUserIds((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) copy.delete(id);
      else copy.add(id);
      return copy;
    });

  const toggleTask = (id) =>
    setSelectedTaskIds((prev) => {
      const copy = new Set(prev);
      if (copy.has(id)) copy.delete(id);
      else copy.add(id);
      return copy;
    });

  const clearForm = () => {
    setTitle("");
    setMessage("");
    setSelectAll(false);
    setSelectedUserIds(new Set());
    setSelectedTaskIds(new Set());
    setType("custom");
    setError("");
  };

  const submit = async (e) => {
    e?.preventDefault?.();
    setError("");

    if (!title.trim()) {
      setError("Please provide a title for the notification.");
      return;
    }
    if (!message.trim()) {
      setError("Please provide a message for the notification.");
      return;
    }

    const userIds = selectAll
      ? users.map((u) => u._id)
      : Array.from(selectedUserIds);
    if (!Array.isArray(userIds) || userIds.length === 0) {
      setError("Select at least one recipient or choose Select all.");
      return;
    }

    const confirmTxt = selectAll
      ? `Send this notification to ALL users (${userIds.length})?`
      : `Send this notification to ${userIds.length} user(s)?`;

    const relatedTaskIds = Array.from(selectedTaskIds);
    const relatedTaskNames = relatedTaskIds
      .map((id) => {
        const t = tasks.find((x) => x._id === id);
        return t ? t.title : null;
      })
      .filter(Boolean);

    const payload = {
      userIds,
      title: title.trim(),
      message: message.trim(),
      type: type || "custom",
      relatedTaskId: relatedTaskIds.length === 1 ? relatedTaskIds[0] : null,
      relatedTaskNames: relatedTaskNames.length ? relatedTaskNames : undefined,
    };

    setConfirmModal({ isOpen: true, text: confirmTxt, payload });
  };

  const executeSend = async () => {
    const { payload } = confirmModal;
    setConfirmModal({ isOpen: false, text: "", payload: null });
    if (!payload) return;

    try {
      setSending(true);
      await notificationService.createAndSend(payload);
      toast.success("Notification sent successfully.");
      setTimeout(() => clearForm(), 900);
    } catch (err) {
      console.error("Failed to send notification", err);
      toast.error(err?.response?.data?.message || "Failed to send notification");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100 p-6">
      {/* inject local hide-scrollbar CSS */}
      <HiddenScrollbarStyles />

      {/* central card */}
      <div className="w-full max-w-3xl glass-card overflow-hidden flex">
        {/* left brand */}
        <div className="hidden md:flex md:w-1/2 items-center justify-center bg-indigo-600 px-8 py-12">
          <div className="text-center">
            <div className="w-28 h-28 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-4">
              <svg
                className="w-12 h-12 text-white"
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

            <h3 className="text-white text-2xl font-semibold mb-2">
              Assignment Manager
            </h3>
            <p className="text-indigo-100/90 text-sm">
              Send targeted notifications to users. Select recipients and
              optionally attach tasks.
            </p>
          </div>
        </div>

        {/* right form */}
        <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col">
          {/* header */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-slate-800">
                Send Custom Notification
              </h2>
              <p className="text-sm text-slate-500">
                Create and send a notification to selected users.
              </p>
            </div>

            <div className="m-2">
              <button
                onClick={() => navigate("/admin/tasks")}
                className="inline-flex items-center gap-2 rounded-md px-3 py-1 text-sm text-slate-700 border border-slate-200 hover:bg-slate-50"
              >
                ← Back
              </button>
            </div>
          </div>

          {/* form area (scrollable) */}
          <div className="flex-1 overflow-auto pr-2 mb-4">
            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Title
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 ml-[2px]"
                  placeholder="Short headline"
                  maxLength={120}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 h-28 resize-y bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 ml-[2px]"
                  placeholder="Write the notification message..."
                  maxLength={1000}
                />
                <div className="text-xs text-slate-400 mt-1">
                  {message.length}/1000
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Type
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 ml-[2px]"
                  >
                    <option value="custom">Custom</option>
                    <option value="announcement">Announcement</option>
                    <option value="reminder">Reminder</option>
                    <option value="new_user">New user</option>
                  </select>
                </div>
              </div>

              {/* selection lists */}
              <div className="grid grid-cols-1 gap-4">
                {/* Users */}
                <div className="w-full">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectAll}
                          onChange={(e) => setSelectAll(e.target.checked)}
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        <span className="text-sm font-medium text-slate-700">
                          Select all users
                        </span>
                      </label>
                    </div>
                    <div className="text-xs text-slate-500">
                      {selectedUserIds.size} selected
                    </div>
                  </div>

                  {/* list container: fixed height (1 card visible), scrollbar hidden */}
                  <div
                    className={`w-full border rounded-xl bg-white p-2 ${LIST_MAX_HEIGHT} hide-scrollbar overflow-y-auto`}
                  >
                    {loadingUsers ? (
                      <div className="text-sm text-slate-500 p-2">
                        Loading users…
                      </div>
                    ) : usersErr ? (
                      <div className="text-sm text-red-600 p-2">{usersErr}</div>
                    ) : users.length === 0 ? (
                      <div className="text-sm text-slate-500 p-2">
                        No users found.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {users.map((u) => {
                          const checked = selectedUserIds.has(u._id);
                          return (
                            <label
                              key={u._id}
                              className={`flex items-center gap-3 p-2 ${
                                checked ? "bg-indigo-50" : ""
                              } cursor-pointer ${CARD_HEIGHT}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleUser(u._id)}
                                className="h-4 w-4 rounded border-gray-300"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-slate-800 truncate">
                                  {u.firstname} {u.lastname}
                                </div>
                                <div className="text-xs text-slate-500 truncate">
                                  {u.email}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Tasks */}
                <div className="w-full">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-medium text-slate-700">
                      Select tasks (optional)
                    </div>
                    <div className="text-xs text-slate-500">
                      {selectedTaskIds.size} selected
                    </div>
                  </div>

                  <div
                    className={`w-full border rounded-xl bg-white p-2 ${LIST_MAX_HEIGHT} hide-scrollbar overflow-y-auto`}
                  >
                    {loadingTasks ? (
                      <div className="text-sm text-slate-500 p-2">
                        Loading tasks…
                      </div>
                    ) : tasksErr ? (
                      <div className="text-sm text-red-600 p-2">{tasksErr}</div>
                    ) : tasks.length === 0 ? (
                      <div className="text-sm text-slate-500 p-2">
                        No tasks found.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {tasks.map((t) => {
                          const checked = selectedTaskIds.has(t._id);
                          return (
                            <label
                              key={t._id}
                              className={`flex items-center gap-3 p-2 ${
                                checked ? "bg-indigo-50" : ""
                              } cursor-pointer ${CARD_HEIGHT}`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleTask(t._id)}
                                className="h-4 w-4 rounded border-gray-300"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-slate-800 truncate">
                                  {t.title}
                                </div>
                                <div className="text-xs text-slate-500 truncate">
                                  {t.description}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <div className="rounded-md bg-red-50 border border-red-100 p-3 text-sm text-red-700 mt-3">
                  {error}
                </div>
              )}
            </form>
          </div>

          {/* action buttons (outside scroll) */}
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={submit}
              disabled={sending}
              className={`flex-1 btn-primary py-3 text-lg ${
                sending
                  ? "opacity-60 cursor-not-allowed"
                  : ""
              }`}
            >
              {sending ? "Sending…" : "Send Notification"}
            </button>

            <button
              type="button"
              onClick={clearForm}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium border hover:bg-slate-50"
            >
              Clear
            </button>

            <button
              type="button"
              onClick={() => navigate(-1)}
              className="ml-auto text-sm text-slate-600 hover:underline"
            >
              Cancel
            </button>
          </div>

          {/* footer */}
          <div className="mt-6 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} Assignment Manager
          </div>
        </div>
      </div>

      {/* assistant */}
      <button
        aria-label="Assistant"
        title="Assistant"
        className="fixed right-6 bottom-6 z-50 w-12 h-12 rounded-full bg-indigo-600 text-white shadow-lg flex items-center justify-center hover:scale-105 transition"
        onClick={() =>
          toast("Hi — I am your assistant.", { icon: "🤖" })
        }
      >
        🤖
      </button>
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ isOpen: false, text: "", payload: null })}
        onConfirm={executeSend}
        title="Send Notification"
        message={confirmModal.text}
        confirmText="Send Notification"
        isDanger={false}
      />
    </div>
  );
}
