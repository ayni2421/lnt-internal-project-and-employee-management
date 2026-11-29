import React, { useEffect, useMemo, useState } from "react";
import API_BASE_URL from "../config/api";
import { useNavigate } from "react-router-dom";
import {
  User, Mail, Shield, Target, CheckCircle2,
  Clock, TrendingUp, Activity, KeyRound,
} from "lucide-react";

// Role badge colours
const ROLE_STYLE = {
  Admin:    "bg-purple-100 text-purple-700",
  Manager:  "bg-blue-100 text-blue-700",
  Employee: "bg-green-100 text-green-700",
  Intern:   "bg-emerald-100 text-emerald-700",
};

const Profile = () => {
  const navigate = useNavigate();

  const storedUser = useMemo(() => {
    try { return JSON.parse(localStorage.getItem("authUser") || "null"); }
    catch { return null; }
  }, []);

  const [loading, setLoading]       = useState(true);
  const [myDashboard, setMyDashboard] = useState(null);
  const [error, setError]           = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("authToken");
        const res = await fetch(`${API_BASE_URL}/api/dashboard/my-dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.message || "Failed to load profile data");
        setMyDashboard(data.dashboard);
        setError("");
      } catch (e) {
        setError(e.message || "Failed to load profile data");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const total      = myDashboard?.totalTasks    || 0;
  const completed  = myDashboard?.completedCount || 0;
  const inProgress = myDashboard?.inProgressCount || 0;
  const todo       = myDashboard?.pendingCount   || 0;

  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
  const activityLevel  = total > 10 ? "High" : total > 5 ? "Medium" : total > 0 ? "Low" : "No Activity";

  const recentCompletedTasks = myDashboard?.recentTasks
    ?.filter(t => t.status === "done")
    .slice(0, 5) || [];

  const role = storedUser?.role || "";

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="min-h-screen transition-all duration-300 ease-in-out pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
          <div className="max-w-4xl mx-auto">

            {/* Page title */}
            <h1 className="text-2xl font-bold text-slate-800 mb-6">My Profile</h1>

            {/* ── Profile card ── */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden mb-6">
              {/* Cover */}
              <div className="h-32 bg-gradient-to-r from-cyan-600 to-blue-900" />

              <div className="px-8 pb-8">
                {/* Avatar */}
                <div className="relative -mt-12 mb-6">
                  <div className="h-24 w-24 rounded-2xl bg-white p-1 shadow-md">
                    <div className="h-full w-full rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                      <User size={40} />
                    </div>
                  </div>
                </div>

                {/* Name + role badge */}
                <div className="flex flex-wrap items-center gap-3 mb-6">
                  <h2 className="text-xl font-black text-slate-900">
                    {storedUser?.name || "—"}
                  </h2>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${ROLE_STYLE[role] || "bg-slate-100 text-slate-600"}`}>
                    {role}
                  </span>
                </div>

                {/* Info grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-1">Email</p>
                    <p className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Mail size={14} className="text-slate-400 shrink-0" />
                      {storedUser?.email || "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-1">Department</p>
                    <p className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Shield size={14} className="text-slate-400 shrink-0" />
                      LNT — {role} level
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Task stats (all roles) ── */}
            {loading ? (
              <div className="text-center py-10 text-slate-400 text-sm">Loading stats…</div>
            ) : error ? (
              <div className="text-center py-10 text-red-500 text-sm">{error}</div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <Stat title="Total Tasks"  value={total}      icon={<Target size={20} />} />
                  <Stat title="Completed"    value={completed}  icon={<CheckCircle2 size={20} />} accent="emerald" />
                  <Stat title="In Progress"  value={inProgress} icon={<TrendingUp size={20} />}  accent="blue" />
                  <Stat title="To Do"        value={todo}       icon={<Clock size={20} />}        accent="amber" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {/* Completion rate bar */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-3">
                      Completion Rate
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-slate-100 rounded-full h-3">
                        <div
                          className="bg-cyan-500 h-3 rounded-full transition-all duration-500"
                          style={{ width: `${completionRate}%` }}
                        />
                      </div>
                      <span className="text-sm font-black text-slate-800 w-10 text-right">
                        {completionRate}%
                      </span>
                    </div>
                  </div>

                  {/* Activity level */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-1">
                      Activity Level
                    </p>
                    <p className="text-lg font-black text-slate-900 flex items-center gap-2">
                      <Activity size={18} className="text-cyan-500" />
                      {activityLevel}
                    </p>
                  </div>
                </div>

                {/* Recently completed */}
                {recentCompletedTasks.length > 0 && (
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-6">
                    <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-4">
                      Recently Completed
                    </p>
                    <ul className="space-y-2">
                      {recentCompletedTasks.map((task) => (
                        <li key={task._id} className="flex items-center gap-3 text-sm text-slate-700">
                          <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                          <span className="flex-1">{task.title}</span>
                          <span className="text-xs text-slate-400">{task.project?.title || ""}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}

            {/* ── Account actions ── */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-4">
                Account
              </p>
              <button
                onClick={() => navigate("/change-password")}
                className="flex items-center gap-3 px-4 py-3 bg-slate-50 hover:bg-slate-100 rounded-xl transition-colors text-sm font-semibold text-slate-700 w-full md:w-auto"
              >
                <KeyRound size={16} className="text-slate-500" />
                Change Password
              </button>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

const ACCENT = {
  emerald: "text-emerald-600",
  blue:    "text-blue-600",
  amber:   "text-amber-600",
};

const Stat = ({ title, value, icon, accent }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-[10px] uppercase tracking-widest font-black text-slate-400">{title}</p>
        <p className={`text-3xl font-black mt-1 ${accent ? ACCENT[accent] : "text-slate-900"}`}>
          {value}
        </p>
      </div>
      <div className={`rounded-xl bg-slate-50 p-3 ${accent ? ACCENT[accent] : "text-slate-700"}`}>
        {icon}
      </div>
    </div>
  </div>
);

export default Profile;
