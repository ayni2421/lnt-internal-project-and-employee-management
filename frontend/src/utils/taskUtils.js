/**
 * Canonical task status values: "todo" | "in_progress" | "done"
 * These helpers convert between DB values and display labels/styles.
 */

export const STATUS_LABEL = {
  todo:        "To Do",
  in_progress: "In Progress",
  done:        "Done",
};

export const STATUS_DOT = {
  todo:        "bg-amber-500",
  in_progress: "bg-blue-500",
  done:        "bg-emerald-500",
};

export const STATUS_BADGE = {
  todo:        "bg-amber-50 text-amber-600 border-amber-100",
  in_progress: "bg-blue-50 text-blue-600 border-blue-100",
  done:        "bg-emerald-50 text-emerald-600 border-emerald-100",
};

export const STATUS_BG = {
  todo:        "bg-slate-50 text-slate-700",
  in_progress: "bg-blue-50 text-blue-600",
  done:        "bg-green-50 text-green-600",
};

export const PRIORITY_LABEL = {
  low:    "Low",
  medium: "Medium",
  high:   "High",
  urgent: "Urgent",
};

export const PRIORITY_BADGE = {
  urgent: "bg-red-200 text-red-800",
  high:   "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  low:    "bg-slate-100 text-slate-500",
};

/** Normalize any legacy status string to canonical value */
export const normalizeStatus = (status) => {
  const v = (status || "").toLowerCase().trim();
  if (["pending", "to do"].includes(v)) return "todo";
  if (["in progress", "in-progress", "inprogress"].includes(v)) return "in_progress";
  if (["completed", "complete"].includes(v)) return "done";
  return v; // already canonical
};

/** Normalize any legacy priority string to canonical value */
export const normalizePriority = (priority) => {
  return (priority || "medium").toLowerCase().trim();
};
