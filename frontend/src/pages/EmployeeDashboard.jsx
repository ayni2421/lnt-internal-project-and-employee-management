import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Clock,
  ArrowRight,
  Target,
  TrendingUp,
} from "lucide-react";

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const [authUser, setAuthUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch tasks from API
  const fetchTasks = async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch("http://localhost:5000/api/tasks", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch tasks");
      }

      const data = await response.json();
      setTasks(data.tasks || []);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      setTasks([]);
    }
  };

  useEffect(() => {
    const storedUser = localStorage.getItem("authUser");
    if (storedUser) {
      setAuthUser(JSON.parse(storedUser));
    }

    // Load real data
    const loadData = async () => {
      setLoading(true);
      await fetchTasks();
      setLoading(false);
    };

    loadData();
  }, []);

  const userName = authUser?.name || authUser?.email || "You";
  const myTasks = tasks.filter(
    (task) =>
      task.assignedTo?._id === authUser?.id ||
      task.assignedTo?.name === userName ||
      task.assignedTo?.email === authUser?.email,
  );

  const todoTasks = myTasks.filter(
    (t) => t.status === "todo",
  ).length;
  const completedTasks = myTasks.filter(
    (t) => t.status === "done",
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <main className="min-h-screen transition-all duration-300 ease-in-out pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
        {/* Header Section */}
        <div className="mb-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <LayoutDashboard size={36} className="text-cyan-600" />
              Employee Dashboard
            </h1>
            <p className="text-slate-500 font-bold mt-1">
              Welcome back, {authUser?.name}
            </p>
          </div>
        </div>
        {/* STATS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          <StatCard
            title="Total Tasks"
            value={myTasks.length}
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
            title="To Do"
            value={todoTasks}
            icon={<Clock size={24} />}
            color="text-amber-600"
            bg="bg-amber-50"
          />
        </div>

        {/* RECENT TASKS */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-8 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-black text-slate-900 text-2xl tracking-tight">
              Recent Tasks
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
              {loading ? (
                <div className="text-center py-12 text-slate-400">
                  Loading tasks…
                </div>
              ) : myTasks.length === 0 ? (
                <div className="text-center py-12">
                  <Target className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No tasks assigned yet</p>
                  <p className="text-sm text-slate-400 mt-2">
                    Your assigned tasks will appear here
                  </p>
                </div>
              ) : (
                myTasks.slice(0, 5).map((task) => (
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
                      ></div>
                      <div>
                        <p className="font-bold text-slate-800 text-lg group-hover:text-cyan-600 transition-colors">
                          {task.title}
                        </p>
                        <p className="text-slate-500 text-sm">
                          {task.project?.title || "No project"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span
                        className={`px-4 py-1.5 text-xs font-black uppercase tracking-widest rounded-xl border-2 ${
                          task.status === "done"
                            ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                            : task.status === "in_progress"
                              ? "bg-blue-50 text-blue-600 border-blue-100"
                              : "bg-amber-50 text-amber-600 border-amber-100"
                        }`}
                      >
                        {task.status || "todo"}
                      </span>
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

const StatCard = ({ title, value, icon, color, bg }) => (
  <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 hover:shadow-xl transition-all duration-300">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600 mb-2">{title}</p>
        <p className="text-3xl font-bold text-slate-900">{value}</p>
      </div>
      <div className={`p-3 ${bg} rounded-xl`}>
        <div className={color}>{icon}</div>
      </div>
    </div>
  </div>
);

export default EmployeeDashboard;
