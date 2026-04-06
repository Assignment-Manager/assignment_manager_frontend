import api from "../axios";

/**
 * Task Service mirroring the OpenAPI "Tasks" tag.
 */
const taskService = {
  /**
   * Create a new task (Admin only)
   * @param {FormData} formData
   */
  createTask: async (formData) => {
    const res = await api.post("/tasks", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  /**
   * Get all tasks (Admin only)
   */
  getAllTasks: async () => {
    const res = await api.get("/tasks");
    return res.data;
  },

  /**
   * Get tasks assigned to current user
   * @param {Object} options { signal }
   */
  getMyTasks: async (options = {}) => {
    const res = await api.get("/tasks/my-tasks", {
      ...options,
      params: { _: Date.now() }, // Cache busting
    });
    return res.data;
  },

  /**
   * Update a task (Admin only)
   * @param {string} id
   * @param {FormData} formData
   */
  updateTask: async (id, formData) => {
    const res = await api.put(`/tasks/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },

  /**
   * Delete a task (Admin only)
   * @param {string} id
   */
  deleteTask: async (id) => {
    const res = await api.delete(`/tasks/${id}`);
    return res.data;
  },

  /**
   * Get task details by ID
   * @param {string} id
   */
  getTaskById: async (id) => {
    const res = await api.get(`/tasks/${id}`);
    return res.data;
  },

  /**
   * Submit a solution for a task
   * @param {string} id
   * @param {FormData} formData
   * @param {Object} options { onUploadProgress }
   */
  submitSolution: async (id, formData, options = {}) => {
    const res = await api.post(`/tasks/${id}/submit`, formData, {
      ...options,
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },
};

export default taskService;
