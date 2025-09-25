// src/pages/Tasks.jsx
import React from "react";
import NotificationBell from "../components/NotificationBell";
import useAuth from "../hooks/useAuth";
import useTasks from "../hooks/useTasks";
import { formatDateTime } from "../utils/taskUtils";

export default function Tasks() {
  const { user, logout } = useAuth();
  const {
    tasks,
    loading,
    uploading,
    selectedFiles,
    fileInputRefs,
    handleFileChange,
    submitFile,
  } = useTasks(user);

  const handleLogout = () => logout();

  if (loading && tasks.length === 0) {
    return (
      <div className="min-h-[calc(100vh-6rem)] bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-gray-600">Loading tasks...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-6rem)] bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6 gap-4">
          <div>
            <h2 className="text-3xl font-bold text-gray-800">📚 My Tasks</h2>
            <p className="text-sm text-gray-500">
              All your assigned tasks and quick actions.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-[17px] text-gray-700 hidden sm:block">
              {user?.firstname} {user?.lastname}
            </div>
            <NotificationBell />
            <button
              onClick={handleLogout}
              type="button"
              className="px-3 py-2 text-[17px] text-red-600 border border-red-600 rounded-xl hover:bg-red-600 hover:text-white transition"
            >
              Logout
            </button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-md p-12 text-center">
            <svg
              className="mx-auto mb-4 h-12 w-12 text-indigo-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 12h6M9 16h6M9 8h6M3 21h18"
              />
            </svg>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              No tasks yet
            </h3>
            <p className="text-sm text-gray-500">
              You're all caught up — check back later or contact your
              instructor.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {tasks.map((t) => {
              const isCompleted =
                Boolean(t.myAssignmentStatus?.isCompleted) ||
                Boolean(t.isCompleted);
              const showUpload = !isCompleted;
              const isUploading = !!uploading[t._id];
              const progress = uploading[t._id]?.progress ?? 0;
              const selected = selectedFiles[t._id];
              const submissionUrl = t.mySubmission?.fileUrl || null;
              const submittedAt =
                t.myAssignmentStatus?.completedAt ||
                t.mySubmission?.submittedAt ||
                null;

              return (
                <article
                  key={t._id}
                  className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition relative"
                  aria-labelledby={`task-title-${t._id}`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <h3
                      id={`task-title-${t._id}`}
                      className="text-lg font-semibold text-gray-900"
                    >
                      {t.title}
                    </h3>
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${
                        isCompleted
                          ? "bg-green-100 text-green-800"
                          : "bg-yellow-100 text-yellow-800"
                      }`}
                    >
                      {isCompleted ? "Submitted" : "Pending"}
                    </span>
                  </div>

                  <p className="text-gray-700 mb-3 text-sm">{t.description}</p>
                  <p className="text-xs text-gray-500 mb-4">
                    ⏳ Deadline: {formatDateTime(t.deadline)}
                  </p>

                  {t.adminFileUrl && (
                    <a
                      href={t.adminFileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block mb-4 px-3 py-1.5 bg-blue-50 text-blue-600 text-sm rounded-lg hover:bg-blue-100"
                    >
                      📄 View Assignment File
                    </a>
                  )}

                  {showUpload ? (
                    <div className="flex flex-col gap-2 mt-3">
                      <label className="text-xs text-gray-600">
                        Upload submission
                      </label>
                      <input
                        ref={(el) => (fileInputRefs.current[t._id] = el)}
                        type="file"
                        accept={
                          /* joined types for input */ "application/pdf,image/png,image/jpeg,application/zip"
                        }
                        onChange={(e) =>
                          handleFileChange(t._id, e.target.files?.[0])
                        }
                        className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 p-2 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
                        aria-label={`File input for task ${t.title}`}
                      />

                      {selected && (
                        <div className="text-sm text-gray-700">
                          Selected:{" "}
                          <span className="font-medium">{selected.name}</span>{" "}
                          <span className="text-xs text-gray-400">
                            ({Math.round(selected.size / 1024)} KB)
                          </span>
                        </div>
                      )}

                      {isUploading && (
                        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                          <div
                            className="h-full transition-all"
                            style={{ width: `${progress}%` }}
                            role="progressbar"
                            aria-valuenow={progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          />
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => submitFile(t._id)}
                          disabled={isUploading || !selected}
                          className={`px-4 py-2 rounded-md text-white font-medium transition ${
                            isUploading || !selected
                              ? "bg-gray-400 cursor-not-allowed"
                              : "bg-indigo-600 hover:bg-indigo-700"
                          }`}
                        >
                          {isUploading ? `Uploading (${progress}%)` : "Submit"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4">
                      <div className="inline-flex items-center gap-3 px-3 py-2 rounded-2xl bg-green-50 text-green-800 shadow-sm">
                        <span className="text-base">✅</span>
                        <div className="flex flex-col">
                          <span className="font-medium text-sm">Submitted</span>
                          <div className="text-xs text-green-700/75">
                            {submittedAt
                              ? `Submitted: ${formatDateTime(submittedAt)}`
                              : "Submission received"}
                          </div>
                        </div>
                      </div>

                      {submissionUrl && (
                        <a
                          href={submissionUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 block text-sm text-blue-600 hover:underline"
                        >
                          🔗 View your submission
                        </a>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
