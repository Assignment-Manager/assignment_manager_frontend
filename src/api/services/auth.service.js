import api from "../axios";

/**
 * Auth Service mirroring the OpenAPI "Auth" tag.
 */
const authService = {
  /**
   * Register a new user
   * @param {Object} payload {firstname, lastname, email, password}
   */
  register: async (payload) => {
    const res = await api.post("/auth/register", payload);
    return res.data;
  },

  /**
   * Login a user
   * @param {Object} credentials {email, password}
   */
  login: async (credentials) => {
    const res = await api.post("/auth/login", credentials);
    return res.data;
  },

  /**
   * Get current user profile
   */
  getMe: async () => {
    const res = await api.get("/auth/me");
    return res.data;
  },

  /**
   * Social login via provider
   * @param {Object} payload
   */
  socialLogin: async (payload) => {
    const res = await api.post("/auth/social-login", payload);
    return res.data;
  },

  /**
   * Logout current session
   */
  logout: async () => {
    const res = await api.post("/auth/logout");
    return res.data;
  },

  /**
   * Get all students (Admin only)
   */
  getAllUsers: async () => {
    const res = await api.get("/auth/all-user");
    return res.data;
  },

  /**
   * Create user by admin
   * @param {Object} payload
   */
  createUserByAdmin: async (payload) => {
    const res = await api.post("/auth/add-user", payload);
    return res.data;
  },

  /**
   * Forgot password request
   * @param {Object} payload {email}
   */
  forgotPassword: async (payload) => {
    const res = await api.post("/auth/forgot-password", payload);
    return res.data;
  },

  /**
   * Reset password request
   * @param {Object} payload {token, password}
   */
  resetPassword: async (payload) => {
    const res = await api.post("/auth/reset-password", payload);
    return res.data;
  },

  /**
   * Delete a user (Admin only)
   * @param {string} id
   */
  deleteUser: async (id) => {
    const res = await api.delete(`/auth/delete-user/${id}`);
    return res.data;
  },
};

export default authService;
