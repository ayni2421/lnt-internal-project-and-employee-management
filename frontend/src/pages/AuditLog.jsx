import React, { useEffect, useState } from "react";
import { ShieldAlert, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const ACTION_STYLE = {
  USER_CREATED:      "bg-green-100 text-green-700",
  USER_ACTIVATED:    "bg-emerald-100 text-emerald-700",
  USER_DEACTIVATED:  "bg-rose-100 text-rose-700",
  ROLE_CHANGED:      "bg-purple-100 text-purple-700",
  PASSWORD_RESET:    "bg-amber-100 text-amber-700",
  PROJECT_DELETED:   "bg-orange-100 text-orange-700",
  TASK_DELETED:      "bg-red-100 text-red-700",
};

const ACTION_LABEL = {
  USER_CREATED:      "User Created",
  USER_ACTIVATED:    "User Activated",
  USER_DEACTIVATED:  "User Deactivated",
  ROLE_CHANGED:      "Role Changed",
  PASSWORD_RESET:    "Password Reset",
  PROJECT_DELETED:   "Project Deleted",
  TASK_DELETED:      "Task Deleted",
};

const AuditLog = () => {
  const [logs, setLogs]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const [page, setPage]       = useState(1);
  const [pages, setPages]     = useState(1);
  const [total, setTotal]     = useState(0);

  const fetchLogs = async (p = 1) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("authToken");
      const res = await fetch(`${API_BASE_URL}/api/audit-logs?page=${p}&limit=15`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to load audit logs");
      setLogs(data.logs);
      setPages(data.pages || 1);
      setTotal(data.total || 0);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLogs(page); }, [page]);

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="min-h-screen pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto">

            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <ShieldAlert size={28} className="text-purple-600" />
              <div>
                <h1 className="text-2xl font-bold text-slate-800">Audit Log</h1>
                <p className="text-sm text-slate-500">{total} total events recorded</p>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {loading ? (
                <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
                  <Loader2 size={20} className="animate-spin" /> Loading…
                </div>
              ) : error ? (
                <div className="text-center py-20 text-rose-500 text-sm">{error}</div>
              ) : logs.length === 0 ? (
                <div className="text-center py-20 text-slate-400 text-sm">
                  No audit events yet. Events are recorded when sensitive actions are performed.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold tracking-wide">
                      <tr>
                        <th className="px-5 py-4 text-left">Action</th>
                        <th className="px-5 py-4 text-left">Performed By</th>
                        <th className="px-5 py-4 text-left">Target</th>
                        <th className="px-5 py-4 text-left">Details</th>
                        <th className="px-5 py-4 text-left">IP Address</th>
                        <th className="px-5 py-4 text-left">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {logs.map((log) => (
                        <tr key={log._id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-5 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${ACTION_STYLE[log.action] || "bg-slate-100 text-slate-600"}`}>
                              {ACTION_LABEL[log.action] || log.action}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-medium text-slate-800">{log.performedBy?.name || "—"}</p>
                            <p className="text-xs text-slate-400">{log.performedBy?.email || ""}</p>
                          </td>
                          <td className="px-5 py-4 text-slate-500 text-xs font-mono">
                            {log.targetType}
                          </td>
                          <td className="px-5 py-4 text-slate-600 text-xs max-w-xs">
                            {Object.entries(log.details || {}).map(([k, v]) => (
                              <div key={k} className="truncate">
                                <span className="font-semibold text-slate-500">{k}:</span> {String(v)}
                              </div>
                            ))}
                          </td>
                          <td className="px-5 py-4 text-slate-400 text-xs font-mono">
                            {log.ipAddress || "—"}
                          </td>
                          <td className="px-5 py-4 text-slate-500 text-xs whitespace-nowrap">
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {pages > 1 && (
                <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100">
                  <p className="text-xs text-slate-500">Page {page} of {pages}</p>
                  <div className="flex gap-2">
                    <button
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      disabled={page >= pages}
                      onClick={() => setPage((p) => p + 1)}
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AuditLog;
