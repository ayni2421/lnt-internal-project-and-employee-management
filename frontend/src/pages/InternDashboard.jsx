import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Clock,
  ArrowRight,
  Target,
  TrendingUp,
  MessageSquare,
} from "lucide-react";

// StatCard component (shared with other dashboards)
const StatCard = ({ title, value, icon, color, bg }) => (
  <div className={`p-6 rounded-[2rem] shadow-sm border border-slate-200 ${bg}`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">
          {title}
        </p>
        <p className={`text-3xl font-black mt-2 ${color}`}>{value}</p>
      </div>
      <div className={`p-3 rounded-xl ${bg} ${color}`}>{icon}</div>
    </div>
  </div>
);

const InternDashboard = () => {
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch dashboard data from API
  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem("authToken");

      // 1. Fetch assigned project
      const projectRes = await fetch(
        `http://localhost:5000/api/projects/assigned`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const projectData = await projectRes.json();
      const assignedProject = projectData.projects?.[0]; // Fix: backend returns array
      setProject(assignedProject);

      if (assignedProject) {
        // 2. Fetch tasks for this project
        const tasksRes = await fetch(
          `http://localhost:5000/api/tasks/project/${assignedProject._id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );

        const tasksData = await tasksRes.json();
        setTasks(tasksData.tasks || []);
      }

      setLoading(false);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Calculations
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(
    (t) => t.status === "done",
  ).length;
  const inProgressTasks = tasks.filter(
    (t) => t.status === "in_progress",
  ).length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Task status toggle — use the dedicated /status endpoint
  const toggleTaskStatus = async (taskId, currentStatus) => {
    try {
      const token = localStorage.getItem("authToken");
      const newStatus = currentStatus === "done" ? "todo" : "done";

      const res = await fetch(`http://localhost:5000/api/tasks/${taskId}/status`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        throw new Error("Failed to update task");
      }

      setTasks(
        tasks.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)),
      );
    } catch (error) {
      alert("Failed to update task");
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="animate-spin text-cyan-600" style={{ width: "48px", height: "48px" }}>
          <Target size={48} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <main className="min-h-screen transition-all duration-300 ease-in-out pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
        {/* Header Section */}
        <div className="mb-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <LayoutDashboard size={36} className="text-cyan-600" />
              Intern Dashboard
            </h1>
            <p className="text-slate-500 font-bold mt-1">
              {project?.title || "No Project Assigned"}
            </p>
          </div>
        </div>

        {/* STATS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          <StatCard
            title="Total Tasks"
            value={totalTasks}
            icon={<Target size={24} />}
            color="text-slate-900"
            bg="bg-slate-50"
          />
          <StatCard
            title="Completed"
            value={completedTasks}
            icon={<TrendingUp size={24} />}
            color="text-emerald-600"
            bg="bg-emerald-50"
          />
          <StatCard
            title="In Progress"
            value={inProgressTasks}
            icon={<Clock size={24} />}
            color="text-amber-600"
            bg="bg-amber-50"
          />
          <StatCard
            title="Completion Rate"
            value={`${completionRate}%`}
            icon={<MessageSquare size={24} />}
            color="text-purple-600"
            bg="bg-purple-50"
          />
        </div>

        {/* PROJECT INFO */}
        {project && (
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden mb-8">
            <div className="p-8 border-b border-slate-100">
              <h2 className="font-black text-slate-900 text-2xl tracking-tight">
                Project Details
              </h2>
            </div>
            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-bold text-lg text-slate-800 mb-2">{project.title}</h3>
                  <p className="text-slate-600 mb-4">{project.description}</p>
                  <div className="space-y-2">
                    <p className="text-sm text-slate-500">
                      <span className="font-medium">Manager:</span> {project.managerId?.name || "Unassigned"}
                    </p>
                    <p className="text-sm text-slate-500">
                      <span className="font-medium">Deadline:</span> {project.deadline ? new Date(project.deadline).toLocaleDateString() : "No deadline"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-6xl font-black text-cyan-600 mb-2">{completionRate}%</div>
                    <p className="text-slate-500 font-medium">Project Progress</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MY TASKS */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-8 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-black text-slate-900 text-2xl tracking-tight">
              My Tasks
            </h2>
            <Link
              to="/tasks"
              className="text-cyan-600 text-sm font-black hover:underline flex items-center gap-2 bg-cyan-50 px-4 py-2 rounded-xl"
            >
              View All <ArrowRight size={16} />
            </Link>
          </div>
          <div className="p-8">
            <div className="space-y-4">
              {tasks.length === 0 ? (
                <div className="text-center py-12">
                  <Target className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No tasks assigned yet</p>
                  <p className="text-sm text-slate-400 mt-2">
                    Your assigned tasks will appear here
                  </p>
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-center justify-between p-6 bg-slate-50 rounded-xl hover:bg-slate-100 transition-all cursor-pointer group"
                    onClick={() => navigate(`/tasks/${task._id}`)}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-3 h-3 rounded-full ${
                          task.status === "done"
                            ? "bg-emerald-500"
                            : task.status === "in_progress"
                              ? "bg-blue-500"
                              : "bg-amber-500"
                        }`}
                      />
                      <div>
                        <p className="font-bold text-slate-800 text-lg group-hover:text-cyan-600 transition-colors">
                          {task.title}
                        </p>
                        <p className="text-slate-500 text-sm">
                          Priority: {task.priority || "Medium"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span
                        className={`px-4 py-1.5 text-xs font-black uppercase tracking-widest rounded-xl border-2 ${
                          task.status === "done"
                            ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                            : task.status === "in_progress"
                              ? "bg-blue-50 text-blue-600 border-blue-100"
                              : "bg-amber-50 text-amber-600 border-amber-100"
                        }`}
                      >
                        {task.status === "in_progress" ? "In Progress" : task.status === "done" ? "Done" : "To Do"}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleTaskStatus(task._id, task.status);
                        }}
                        className="px-3 py-1 text-xs font-bold bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
                      >
                        Toggle
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        </div>
      </main>
    </div>
  );
};

export default InternDashboard;
