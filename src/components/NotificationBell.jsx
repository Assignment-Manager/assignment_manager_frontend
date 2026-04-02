// src/components/NotificationBell.jsx
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import useAuth from "../hooks/useAuth";
import { toast } from "react-hot-toast";

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const bellRef = useRef(null);
  const unreadRef = useRef(0); // Add reference to track unread count changes unattended
  const hasWelcomed = useRef(false);

  const fetchNotifications = async (isPolling = false) => {
    try {
      if (!isPolling) setLoading(true);
      const res = await api.get("/notifications");
      const currentUnread = res.data.unreadCount || 0;
      const currentItems = res.data.notifications || [];

      setUnread(currentUnread);
      setItems(currentItems);

      // 1. Popup on login if unread messages are present
      if (!isPolling && currentUnread > 0 && !hasWelcomed.current) {
        hasWelcomed.current = true;
        toast(
          <div 
            className="cursor-pointer flex items-center gap-2 font-medium" 
            onClick={() => { setOpen(true); toast.dismiss(); }}
          >
            <span>You have {currentUnread} unread notification(s)</span>
          </div>,
          { icon: "📬" }
        );
      }

      // 2. Popup if count increases while already logged in (polling catches new message)
      if (isPolling && currentUnread > unreadRef.current) {
        const newest = currentItems[0];
        toast(
          <div 
            className="cursor-pointer flex flex-col" 
            onClick={() => { setOpen(true); toast.dismiss(); }}
          >
            <span className="font-semibold text-sm">{newest?.title || "New Message"}</span>
            <span className="text-xs text-gray-600 mt-1 line-clamp-2">{newest?.message || "You have a new notification"}</span>
          </div>,
          { icon: "🔔" }
        );
      }

      // Update ref to compare against on next poll
      unreadRef.current = currentUnread;
    } catch (err) {
      console.error("Failed to fetch notifications", err);
    } finally {
      if (!isPolling) setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();

    // Poll server periodically to update notification bell state (much lighter on server)
    const interval = setInterval(() => {
      fetchNotifications(true);
    }, 30000);

    // Listen for custom push events from App.jsx's FCM foreground listener
    // Passing true treats it as a background fetch which triggers the toast popup IF unread count went up
    const handlePush = () => fetchNotifications(true);
    window.addEventListener("push-notification", handlePush);

    return () => {
      clearInterval(interval);
      window.removeEventListener("push-notification", handlePush);
    };
  }, []);

  // close when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      await fetchNotifications();
    } catch (err) {
      console.error("Failed to mark read", err);
    }
  };

  const deleteNotification = async (e, id) => {
    e.stopPropagation(); // prevent clicking the notification body
    try {
      await api.delete(`/notifications/${id}`);
      await fetchNotifications();
    } catch (err) {
      console.error("Failed to delete notification", err);
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch("/notifications/mark-all-read");
      await fetchNotifications();
    } catch (err) {
      console.error("Failed to mark all read", err);
    }
  };

  const handleNotificationClick = async (notif) => {
    // If the related resource no longer exists, don't navigate; just mark read
    if (!notif) return;
    try {
      // mark as read first
      if (!notif.isRead) {
        await api.patch(`/notifications/${notif._id}/read`);
      }
      // refresh local list (optional)
      await fetchNotifications();
    } catch (err) {
      console.error("Failed to mark notification read before navigation", err);
    }

    // If related resource exists and we have an id, navigate to it.
    if (notif.relatedExists && notif.relatedTaskId) {
      // choose admin vs user path
      const isAdmin = user?.role === "admin";
      const dest = isAdmin ? `/admin/tasks/${notif.relatedTaskId}` : "/tasks/me";
      // safe navigate
      navigate(dest);
      // close dropdown
      setOpen(false);
      return;
    }

    // if no related resource or it was removed, do nothing more (we already marked read)
    // Optionally you could show a toast or modal explaining it was deleted.
  };

  const hasUnread = unread > 0;

  const renderSkeleton = (key) => (
    <div
      key={key}
      className="p-4 border-b border-gray-100 last:border-none animate-pulse"
    >
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-full bg-gray-200" />
        <div className="flex-1">
          <div className="h-3 w-3/5 rounded bg-gray-200 mb-2" />
          <div className="h-3 w-1/2 rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );

  const Avatar = ({ text }) => {
    const initial = text ? String(text).trim().charAt(0).toUpperCase() : "?";
    return (
      <div className="h-9 w-9 flex items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-semibold text-sm">
        {initial}
      </div>
    );
  };

  // Notification item adjusted to show deleted state and safe open action
  const NotificationItem = ({ i }) => {
    const time = i.createdAt ? new Date(i.createdAt).toLocaleString() : "";
    const unreadCls = !i.isRead
      ? "bg-indigo-50/40 border-l-4 border-indigo-300"
      : "bg-white";
    const titleCls = !i.isRead
      ? "text-indigo-900 font-semibold"
      : "text-gray-800 font-medium";

    return (
      <div
        key={i._id}
        className={`p-4 border-b border-gray-100 last:border-none hover:bg-gray-50 transition ${unreadCls}`}
      >
        <div className="flex items-start gap-3">
          <div>
            {i.avatarUrl ? (
              <img
                src={i.avatarUrl}
                alt={i.title || "avatar"}
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : (
              <Avatar text={i.title || i.from || i.message} />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div
                  className={`${titleCls} leading-tight break-words cursor-pointer`}
                  onClick={() => handleNotificationClick(i)}
                >
                  {i.title}
                </div>

                <p className="text-sm text-gray-600 mt-1 line-clamp-2 md:line-clamp-3">
                  {i.message}
                </p>

                {/* If the notification referenced a deleted resource, show that */}
                {!i.relatedExists && i.relatedTaskId && (
                  <div className="mt-2 text-xs text-amber-700 bg-amber-50 inline-block px-2 py-1 rounded">
                    Related item removed
                  </div>
                )}
              </div>

              <div className="flex-shrink-0 ml-3 text-right">
                <div className="text-xs text-gray-400 whitespace-nowrap">
                  {time}
                </div>

                <div className="mt-2 flex flex-row items-center gap-3 justify-end">
                  {!i.isRead && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        markRead(i._id);
                      }}
                      className="text-xs text-indigo-600 hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                  <button
                    onClick={(e) => deleteNotification(e, i._id)}
                    className="text-xs text-red-500 hover:text-red-700 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div ref={bellRef} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) fetchNotifications();
            return next;
          });
        }}
        className="relative p-2 rounded-full text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition"
        title="Notifications"
      >
        <span className="text-2xl" aria-hidden>
          🔔
        </span>

        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-semibold text-white shadow">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="hidden sm:block">
            <div
              role="menu"
              aria-label="Notifications"
              className="absolute right-0 mt-2 w-80 md:w-96 lg:w-[28rem] max-h-[28rem] overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl z-50 ring-1 ring-black ring-opacity-5"
            >
              <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100">
                <div className="text-sm font-medium text-gray-800">
                  Notifications
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={!hasUnread}
                    className={`text-xs ${
                      hasUnread
                        ? "text-gray-600 hover:underline"
                        : "text-gray-300 cursor-not-allowed"
                    }`}
                  >
                    Mark all read
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="p-1 rounded hover:bg-gray-100"
                    aria-label="Close notifications"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {loading && (
                <div>
                  {renderSkeleton("s1")}
                  {renderSkeleton("s2")}
                  {renderSkeleton("s3")}
                </div>
              )}

              {!loading && items.length === 0 && (
                <div className="p-6 text-center text-sm text-gray-500">
                  No notifications
                </div>
              )}

              {!loading &&
                items.map((i) => <NotificationItem key={i._id} i={i} />)}

              <div className="px-4 py-3 text-center text-xs text-gray-400">
                {items.length > 0 ? "End of notifications" : ""}
              </div>
            </div>
          </div>

          {/* Mobile bottom-sheet */}
          <div className="block sm:hidden">
            <div className="fixed inset-0 z-50">
              <div
                className="absolute inset-0 bg-black/40"
                onClick={() => setOpen(false)}
                aria-hidden
              />
              <div className="absolute left-0 right-0 bottom-0 rounded-t-xl bg-white shadow-xl max-h-[70vh] overflow-y-auto">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                  <div className="text-sm font-medium text-gray-800">
                    Notifications
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={markAllRead}
                      disabled={!hasUnread}
                      className={`text-xs ${
                        hasUnread
                          ? "text-gray-600 hover:underline"
                          : "text-gray-300 cursor-not-allowed"
                      }`}
                    >
                      Mark all
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="p-1 rounded hover:bg-gray-100"
                      aria-label="Close notifications"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {loading && (
                  <div>
                    {renderSkeleton("m1")}
                    {renderSkeleton("m2")}
                  </div>
                )}

                {!loading && items.length === 0 && (
                  <div className="p-6 text-center text-sm text-gray-500">
                    No notifications
                  </div>
                )}

                {!loading &&
                  items.map((i) => <NotificationItem key={i._id} i={i} />)}

                <div className="px-4 py-4 text-center text-xs text-gray-400">
                  {items.length > 0 ? "End of notifications" : ""}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
