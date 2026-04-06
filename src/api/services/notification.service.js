import api from "../axios";

/**
 * Notification Service mirroring the OpenAPI "Notifications" tag.
 */
const notificationService = {
  /**
   * Get all notifications for current user
   */
  getNotifications: async () => {
    const res = await api.get("/notifications");
    return res.data;
  },

  /**
   * Mark a notification as read
   * @param {string} id
   */
  markAsRead: async (id) => {
    const res = await api.patch(`/notifications/${id}/read`);
    return res.data;
  },

  /**
   * Delete a specific notification
   * @param {string} id
   */
  deleteNotification: async (id) => {
    const res = await api.delete(`/notifications/${id}`);
    return res.data;
  },

  /**
   * Mark all notifications as read
   */
  markAllRead: async () => {
    const res = await api.patch("/notifications/mark-all-read");
    return res.data;
  },

  /**
   * Mark notifications as related to deleted task (Admin only)
   * @param {string} taskId
   */
  markRelatedDeleted: async (taskId) => {
    const res = await api.patch(`/notifications/related/${taskId}/mark-deleted`);
    return res.data;
  },

  /**
   * Delete all notifications related to a task (Admin only)
   * @param {string} taskId
   */
  deleteRelatedNotifications: async (taskId) => {
    const res = await api.delete(`/notifications/related/${taskId}`);
    return res.data;
  },

  /**
   * Create and send a notification (Admin only)
   * @param {Object} payload
   */
  createAndSend: async (payload) => {
    const res = await api.post("/notifications/create-and-send", payload);
    return res.data;
  },
};

export default notificationService;
