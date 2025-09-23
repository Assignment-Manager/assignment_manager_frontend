// src/utils/taskUtils.js
export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/zip",
];

export function formatDateTime(iso) {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

/**
 * Normalize a raw task object from server into a consistent shape for UI.
 * currentUserId is the authenticated user's id (string or null) and is used
 * to derive per-user myAssignmentStatus and mySubmission fields.
 */
export function normalizeTask(raw = {}, currentUserId = null) {
  if (!raw) return raw;

  const findKey = (obj, candidates = []) => {
    if (!obj) return undefined;
    for (const c of candidates) {
      if (c in obj) return obj[c];
    }
    // case-insensitive fallback
    const keys = Object.keys(obj || {});
    for (const cand of candidates) {
      const found = keys.find((k) => k.toLowerCase() === cand.toLowerCase());
      if (found) return obj[found];
    }
    return undefined;
  };

  const findArray = (obj, candidates = []) => {
    const v = findKey(obj, candidates);
    if (Array.isArray(v)) return v;
    return v ? (Array.isArray(v.items) ? v.items : []) : [];
  };

  const asBoolean = (val) => {
    if (typeof val === "boolean") return val;
    if (typeof val === "string") {
      const s = val.toLowerCase();
      return ["true", "1", "yes"].includes(s);
    }
    if (typeof val === "number") return val !== 0;
    return Boolean(val);
  };

  const assignedToArr = findArray(raw, [
    "assignedTo",
    "assigned_to",
    "assignedto",
    "assigned",
  ]);
  const submissionsArr = findArray(raw, [
    "submissions",
    "submission",
    "submits",
    "userSubmissions",
  ]);

  const matchUserId = (val) => {
    if (!currentUserId || val === undefined || val === null) return false;
    try {
      const s1 = String(currentUserId);
      const s2 = String(val);
      if (s1 === s2) return true;
      if (typeof val === "object") {
        const cand = String(
          val._id || val.userId || (val.user && val.user._id) || ""
        );
        return cand && cand === s1;
      }
      return false;
    } catch {
      return false;
    }
  };

  const assignedEntry =
    assignedToArr.find((a) => matchUserId(a.userId || a.user || a._id)) || null;

  const submissionEntry =
    submissionsArr.find((s) => matchUserId(s.userId || s.user || s._id)) ||
    null;

  const myAssignmentStatus = assignedEntry
    ? {
        isCompleted: asBoolean(
          assignedEntry.isCompleted ??
            assignedEntry.completed ??
            assignedEntry.done
        ),
        completedAt:
          assignedEntry.completedAt ||
          assignedEntry.completed_at ||
          assignedEntry.completed ||
          null,
      }
    : null;

  const mySubmission = submissionEntry
    ? {
        fileUrl:
          submissionEntry.fileUrl ||
          submissionEntry.file_url ||
          submissionEntry.url ||
          null,
        submittedAt:
          submissionEntry.submittedAt ||
          submissionEntry.submitted_at ||
          submissionEntry.createdAt ||
          submissionEntry.created_at ||
          null,
      }
    : null;

  const topLevelCompleted = asBoolean(
    findKey(raw, [
      "isCompleted",
      "iscompleted",
      "is_completed",
      "completed",
      "done",
    ])
  );

  const adminFileUrl =
    findKey(raw, [
      "adminFileUrl",
      "admin_file_url",
      "adminfileurl",
      "adminFile",
      "admin_file",
    ]) || null;

  return {
    ...raw,
    adminFileUrl,
    myAssignmentStatus,
    mySubmission,
    isCompleted:
      Boolean(myAssignmentStatus?.isCompleted) || Boolean(topLevelCompleted),
  };
}
