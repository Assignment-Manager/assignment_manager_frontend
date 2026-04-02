// src/pages/EditTask.jsx
import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import useEditTask from "../hooks/useEditTask";
import ConfirmModal from "../components/ConfirmModal";
import { toast } from "react-hot-toast";

export default function EditTask() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams(); // <<< add this here

  // pass id into the hook
  const props = useEditTask(id);

  const [confirmModalOpen, setConfirmModalOpen] = React.useState(false);

  const {
    title,
    setTitle,
    description,
    setDescription,
    deadline,
    setDeadline,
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
    fileRef,
    file,
    onFileChange,
    removeFileLocal,
    existingFileUrl,
    removeExisting,
    formatBytes,
    loading,
    saving,
    error,
    submit,
  } = props;

  const handleCancel = () => navigate("/admin/tasks");

  const executeSubmit = async () => {
    try {
      await submit();
      toast.success("Task updated");
      navigate("/admin/tasks");
    } catch {
      // hook already sets error; optionally notify
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (selectedUserIds.size === 0) {
      setConfirmModalOpen(true);
      return;
    }
    await executeSubmit();
  };

  if (loading) {
    return (
      <div className="p-6 max-w-3xl mx-auto text-center">
        <div className="text-gray-600">Loading task…</div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center bg-transparent px-4 py-6">
      <div className="w-full max-w-5xl glass-card overflow-hidden">
        <div className="md:flex h-full">
          <aside className="hidden md:flex md:w-1/3 items-center justify-center bg-indigo-600 px-6 py-8 rounded-l-3xl">
            <div className="text-center text-white px-2">
              <div className="w-20 h-20 mx-auto rounded-full bg-white/10 flex items-center justify-center mb-4">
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
              <h3 className="text-lg font-semibold mb-1">Edit Task</h3>
              <p className="text-sm text-indigo-100/90">
                Update details, manage assignees, and replace or remove the
                assignment file.
              </p>
              <div className="text-xs text-indigo-100/80 mt-4">
                Admin: {user?.firstname}
              </div>
            </div>
          </aside>

          <main className="w-full md:w-2/3 p-6 flex flex-col">
            <div className="overflow-auto pr-2">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    Edit Task
                  </h2>
                  <p className="text-sm text-slate-500">
                    Make changes and update assignments.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="inline-flex items-center gap-2 rounded-md bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-300 transition"
                  >
                    ← Back
                  </button>
                  <div className="text-xs text-gray-500 hidden sm:block">
                    Admin: {user?.firstname}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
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
                      className="mt-1 w-full rounded-xl border px-3 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-200"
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

                {/* File block */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Assignment File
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
                      {file ? "Change file" : "Choose file"}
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
                        ) : existingFileUrl ? (
                          <>
                            <div className="text-sm font-medium truncate">
                              {existingFileUrl.split("/").pop()}
                            </div>
                            <div className="text-xs text-gray-500">
                              Uploaded file on record
                            </div>
                          </>
                        ) : (
                          <div className="text-sm text-gray-500">
                            No file selected (max 10MB)
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {file && (
                          <button
                            type="button"
                            onClick={removeFileLocal}
                            className="text-red-600 text-sm px-3 py-1 rounded hover:bg-red-50"
                          >
                            Remove
                          </button>
                        )}
                        {existingFileUrl && !file && (
                          <button
                            type="button"
                            onClick={removeExisting}
                            className="text-red-600 text-sm px-3 py-1 rounded hover:bg-red-50"
                          >
                            Remove existing
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Assign controls */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700">
                        Assign to users
                      </label>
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
                      className="flex-1 rounded-xl border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="text-indigo-600 text-sm"
                    >
                      Clear
                    </button>
                  </div>

                  <div className="max-h-44 sm:max-h-60 overflow-auto border rounded-xl bg-gray-50 p-2">
                    {usersLoading ? (
                      <div className="text-sm text-gray-500 p-2">
                        Loading users…
                      </div>
                    ) : filtered.length === 0 ? (
                      <div className="text-sm text-gray-500 p-2">No users</div>
                    ) : (
                      filtered.map((u) => {
                        const uid = u._id || u.id;
                        const checked = selectedUserIds.has(uid);
                        const isCompleted = !!completedMap[uid];
                        return (
                          <label
                            key={uid}
                            className="flex items-center gap-3 p-2 rounded hover:bg-white cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleUser(uid)}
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

                            <div className="flex items-center gap-2">
                              <label className="inline-flex items-center gap-1 text-xs">
                                <input
                                  type="checkbox"
                                  checked={isCompleted}
                                  onChange={() => toggleCompletedFlag(uid)}
                                  className="h-4 w-4"
                                />
                                <span className="text-gray-600">Done</span>
                              </label>
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {error && <div className="text-sm text-red-600">{error}</div>}
              </form>
            </div>

            <div className="mt-4 sticky bottom-0 bg-white/70 backdrop-blur-sm pt-3 -mx-6 px-6 pb-6 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row items-center gap-3 justify-end">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="w-full sm:w-auto px-4 py-2 border rounded-xl text-sm hover:bg-gray-50"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className="w-full sm:w-auto px-5 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>

            <div className="mt-3 text-center text-xs text-slate-400">
              © {new Date().getFullYear()} Assignment Manager
            </div>
          </main>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={executeSubmit}
        title="Unassign All Users"
        message="You are about to unassign all users from this task. Do you want to continue?"
        confirmText="Continue"
        isDanger={true}
      />
    </div>
  );
}
