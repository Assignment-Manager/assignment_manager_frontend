import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { toast } from "react-hot-toast";
import ConfirmModal from "../components/ConfirmModal";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [confirmState, setConfirmState] = useState({ isOpen: false, userId: null });

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await api.get("/auth/all-user");
      setUsers(res.data.users || []);
      setTotal(res.data.total || res.data.users?.length || 0);
    } catch (err) {
      console.error("Failed to fetch users", err);
      setError("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = (userId) => {
    setConfirmState({ isOpen: true, userId });
  };

  const handleDelete = async () => {
    const userId = confirmState.userId;
    setConfirmState({ isOpen: false, userId: null });
    if (!userId) return;
    try {
      // Don't set global loading true if you still want to see the table,
      // but if you do, UI will hide table. Let's just use toast promises or standard loading.
      toast.loading("Deleting user...", { id: `delete-${userId}` });
      await api.delete(`/auth/delete-user/${userId}`);
      toast.success("User deleted successfully!", { id: `delete-${userId}` });
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      setTotal((prev) => prev - 1);
    } catch (err) {
      console.error("Failed to delete user", err);
      toast.error(err.response?.data?.message || "Failed to delete user", { id: `delete-${userId}` });
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <div className="px-4 py-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex flex-col">
          <div className="flex items-center gap-3">
            <Link
              to="/admin/tasks"
              className="text-gray-500 hover:text-indigo-600 transition"
              aria-label="Back to Admin Dashboard"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 pl-1">
              System Users
            </h1>
          </div>
          <p className="mt-2 text-sm text-gray-500 ml-10">
            Total normal users in system: <span className="font-semibold text-indigo-600">{total}</span>
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="ml-0 md:ml-10">
        {loading ? (
          <div className="text-gray-600">Loading users...</div>
        ) : error ? (
          <div className="text-red-500">{error}</div>
        ) : users.length === 0 ? (
          <div className="text-gray-600">No users found</div>
        ) : (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600">
                <thead className="bg-gray-50 text-gray-700 border-b">
                  <tr>
                    <th className="px-6 py-4 font-medium">Name</th>
                    <th className="px-6 py-4 font-medium">Email</th>
                    <th className="px-6 py-4 font-medium">Role</th>
                    <th className="px-6 py-4 font-medium">Created At</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-900">
                        {u.firstname} {u.lastname || ""}
                      </td>
                      <td className="px-6 py-4">{u.email}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500 whitespace-nowrap">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => confirmDelete(u._id)}
                          className="text-red-500 hover:text-red-700 bg-red-50/50 hover:bg-red-100 p-2 rounded-xl transition-colors inline-block"
                          title="Delete User"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState({ isOpen: false, userId: null })}
        onConfirm={handleDelete}
        title="Delete User"
        message="Are you sure you want to delete this user? This action cannot be undone."
        confirmText="Delete"
        isDanger={true}
      />
    </div>
  );
}
