import api from "../axios";

/**
 * FCM Service mirroring the OpenAPI "FCM" tag.
 */
const fcmService = {
  /**
   * Save or update FCM token for the current user
   * @param {string} token
   */
  saveToken: async (token) => {
    const res = await api.post("/fcm/token", { token });
    return res.data;
  },

  /**
   * Remove an FCM token from the current user
   * @param {string} token
   */
  removeToken: async (token) => {
    const res = await api.post("/fcm/token/remove", { token });
    return res.data;
  },
};

export default fcmService;
