import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Briefcase, Users, PlusCircle,
  CheckSquare, CheckCircle, User, Eye, Edit, X, Loader2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import API_BASE_URL from "../config/api";
import { TaskStatusPie, TasksPerUserBar, ProjectProgressBar } from "../components/DashboardCharts";

const StatCard = ({ title, value, icon, color, bg, trend }) => (
  <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 hover:shadow-xl transition-all duration-300">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600 mb-2">{title}</p>
        <p className="text-3xl font-bold text-gray-900">{value}</p>
        {trend && (
          <div className="flex items-center mt-2">
            <span
              className={`text-sm font-medium ${trend.isPositive ? "text-green-600" : "text-red-600"}`}
            >
              {trend.isPositive ? "↑" : "↓"} {trend.value}%
            </span>
            <span className="text-xs text-gray-500 ml-2">from last month</span>
          </div>
        )}
      </div>
      <div className={`p-3 rounded-xl ${bg}`}>{icon}</div>
    </div>
  </div>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [projects, setProjects] = useState([]);
  const [tasksPerUser, setTasksPerUser] = useState([]);
  const [stats, setStats] = useState({
    totalProjects: 0, totalTasks: 0, completedTasks: 0,
    pendingTasks: 0, inProgressTasks: 0, completionRate: 0,
  });
  const [managers, setManagers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [newProject, setNewProject] = useState({
    title: "",
    description: "",
    managerId: "",
    deadline: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  
  const fetchProjects = async () => {
    try {
      // Admin sees all projects
      const response = await fetch(`${API_BASE_URL}/api/projects`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok && data.success) {
        const projectsData = data.projects || [];
        setProjects(Array.isArray(projectsData) ? projectsData : []);
      } else {
        setProjects([]);
      }
    } catch (err) {
      console.error("Error fetching projects:", err);
      setProjects([]);
    }
  };

  const fetchManagers = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/users?role=Manager`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setManagers(data?.success && Array.isArray(data.users) ? data.users : []);
    } catch (err) {
      console.error("Error fetching managers:", err);
      setManagers([]);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/dashboard/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok && data.success && data.stats) setStats(data.stats);
    } catch (err) {
      console.error("Error fetching dashboard stats:", err);
    }
  };

  const fetchTasksPerUser = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/dashboard/tasks-per-user`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok && data.success) setTasksPerUser(data.tasksPerUser || []);
    } catch (err) {
      console.error("Error fetching tasks per user:", err);
    }
  };

  const handleCreate = async () => {
    try {
      setIsSubmitting(true);
      const response = await fetch(`${API_BASE_URL}/api/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(newProject),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        setShowModal(false);
        setNewProject({ title: "", description: "", managerId: "", deadline: "" });
        setErrors({});
        await fetchProjects();
      } else {
        setErrors({ general: data.message || "Failed to create project" });
      }
    } catch (err) {
      setErrors({ general: "Network error. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    fetchManagers();
    fetchProjects();
    fetchStats();
    fetchTasksPerUser();
  }, []);

  return (  
    <div className="min-h-screen bg-gray-50 font-sans">
      <main className="min-h-screen transition-all duration-300 ease-in-out pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
        {/* HEADER SECTION */}
        <div className="mb-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-gray-900 tracking-tight flex items-center gap-3">
              <LayoutDashboard size={36} className="text-blue-600" />
              {user?.role === "Admin"
                ? "Admin Dashboard"
                : `${user?.name || "Team"} Dashboard`}
            </h1>
            <p className="text-gray-500 font-bold mt-1">
              {user?.role === "Admin"
                ? "Comprehensive system administration and team management."
                : "Monitor assignments, milestones, and performance in one place."}
            </p>
          </div>
        </div>

        {/* STATS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          <StatCard
            title="Total Projects"
            value={stats.totalProjects}
            icon={<Briefcase size={24} />}
            color="text-slate-900"
            bg="bg-slate-50"
          />
          <StatCard
            title="Active Tasks"
            value={stats.activeTasks}
            icon={<CheckSquare size={24} />}
            color="text-slate-900"
            bg="bg-slate-50"
          />
          <StatCard
            title="Team Members"
            value={stats.totalUsers}
            icon={<Users size={24} />}
            color="text-slate-900"
            bg="bg-slate-50"
          />
          <StatCard
            title="Completed Projects"
            value={stats.completedProjects}
            icon={<CheckCircle size={24} />}
            color="text-slate-900"
            bg="bg-slate-50"
          />
        </div>

        {/* ── ANALYTICS CHARTS ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <p className="text-xs uppercase tracking-widest font-black text-slate-400 mb-4">Task Status</p>
            <TaskStatusPie
              completed={stats.completedTasks}
              inProgress={stats.inProgressTasks}
              todo={stats.pendingTasks}
            />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <p className="text-xs uppercase tracking-widest font-black text-slate-400 mb-4">Project Progress</p>
            <ProjectProgressBar data={projects} />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <p className="text-xs uppercase tracking-widest font-black text-slate-400 mb-4">Tasks Per Team Member</p>
            <TasksPerUserBar data={tasksPerUser} />
          </div>
        </div>

        {/* RECENT PROJECTS TABLE */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Recent Projects
            </h2>
            <div className="flex items-center gap-3">
              {user?.role === "Admin" && (
                <button
                  onClick={() => setShowModal(true)}
                  className="px-6 py-3 bg-cyan-600 text-white font-black rounded-xl hover:bg-cyan-700 transition-all shadow-lg shadow-cyan-100 flex items-center gap-2"
                >
                  <PlusCircle size={20} />
                  Create Project
                </button>
              )}
              <button
                onClick={() => navigate("/projects")}
                className="px-6 py-3 bg-slate-900 text-white font-black rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-slate-100 flex items-center gap-2"
              >
                <PlusCircle size={20} />
                View All Projects
              </button>
            </div>
          </div>

          {/* Projects Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left p-4 font-black uppercase text-slate-600 tracking-wider">
                    Project
                  </th>
                  <th className="text-left p-4 font-black uppercase text-slate-600 tracking-wider">
                    Manager
                  </th>
                  <th className="text-left p-4 font-black uppercase text-slate-600 tracking-wider">
                    Status
                  </th>
                  <th className="text-left p-4 font-black uppercase text-slate-600 tracking-wider">
                    Deadline
                  </th>
                  <th className="text-left p-4 font-black uppercase text-slate-600 tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {projects.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center p-8 text-gray-500">
                      No projects found. Start by creating your first project!
                    </td>
                  </tr>
                ) : (
                  projects.map((project) => (
                    <tr
                      key={project._id}
                      className="border-b border-gray-100 hover:bg-slate-50 transition-colors"
                    >
                      <td className="p-4">
                        <div className="font-medium text-slate-900">
                          {project.title}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                            <User size={16} className="text-slate-600" />
                          </div>
                          <span className="text-sm text-slate-700">
                            {project.managerId?.name || "Unassigned"}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                            project.status === "Completed"
                              ? "bg-green-100 text-green-800"
                              : project.status === "In Progress"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {project.status}
                        </span>
                      </td>
                      <td className="p-4 font-medium text-slate-700">
                        {new Date(project.deadline).toLocaleDateString()}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => navigate(`/projects/${project._id}`)}
                            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            title="View Details"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => navigate(`/projects/${project._id}`)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Project"
                          >
                            <Edit size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      </main>

      {/* CREATE PROJECT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[calc(100vh-4rem)] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 md:p-8 border-b border-slate-100">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  Create New Project
                </h2>
                <p className="text-slate-500 font-medium mt-1">
                  Initialize a new project and assign a manager
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
              >
                <X size={24} className="text-slate-400" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 md:p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-18rem)]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-1">
                    Created by
                  </p>
                  <p className="text-sm font-bold text-slate-700">
                    {user?.name || "Current Admin"}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-1">
                    Manager selection
                  </p>
                  <p className="text-sm font-bold text-slate-700">
                    {newProject.managerId ? "Manager selected" : "Pending manager selection"}
                  </p>
                </div>
              </div>

              {/* Project Title */}
              <div className="space-y-2">
                <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                  Project Title
                </label>
                <input
                  type="text"
                  placeholder="Enter project title..."
                  value={newProject.title}
                  onChange={(e) => {
                    setNewProject({ ...newProject, title: e.target.value });
                    if (errors.title) setErrors({ ...errors, title: "" });
                  }}
                  className={`w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all ${
                    errors.title
                      ? "border-red-300 focus:border-red-500"
                      : "border-slate-200 focus:border-cyan-500"
                  }`}
                />
                {errors.title && (
                  <p className="text-red-500 text-sm font-medium">
                    {errors.title}
                  </p>
                )}
              </div>

              {/* Project Description */}
              <div className="space-y-2">
                <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                  Project Description
                </label>
                <textarea
                  placeholder="Enter project description..."
                  value={newProject.description}
                  onChange={(e) => {
                    setNewProject({
                      ...newProject,
                      description: e.target.value,
                    });
                    if (errors.description)
                      setErrors({ ...errors, description: "" });
                  }}
                  className={`w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all resize-none min-h-[120px] ${
                    errors.description
                      ? "border-red-300 focus:border-red-500"
                      : "border-slate-200 focus:border-cyan-500"
                  }`}
                />
                {errors.description && (
                  <p className="text-red-500 text-sm font-medium">
                    {errors.description}
                  </p>
                )}
              </div>

              {/* Project Deadline */}
              <div className="space-y-2">
                <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                  Project Deadline
                </label>
                <input
                  type="date"
                  value={newProject.deadline}
                  onChange={(e) => {
                    setNewProject({ ...newProject, deadline: e.target.value });
                    if (errors.deadline) setErrors({ ...errors, deadline: "" });
                  }}
                  className={`w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all ${
                    errors.deadline
                      ? "border-red-300 focus:border-red-500"
                      : "border-slate-200 focus:border-cyan-500"
                  }`}
                />
                {errors.deadline && (
                  <p className="text-red-500 text-sm font-medium">
                    {errors.deadline}
                  </p>
                )}
              </div>

              {/* Manager Selection */}
              <div className="space-y-2">
                <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                  Project manager
                </label>
                <select
                  value={newProject.managerId}
                  onChange={(e) => {
                    setNewProject({ ...newProject, managerId: e.target.value });
                    if (errors.managerId)
                      setErrors({ ...errors, managerId: "" });
                  }}
                  className={`w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all appearance-none ${
                    errors.managerId
                      ? "border-red-300 focus:border-red-500"
                      : "border-slate-200 focus:border-cyan-500"
                  }`}
                >
                  <option value="">Select a manager...</option>
                  {managers.map((manager) => (
                    <option key={manager._id} value={manager._id}>
                      {manager.name}
                    </option>
                  ))}
                </select>
                {errors.managerId && (
                  <p className="text-red-500 text-sm font-medium">
                    {errors.managerId}
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-4 p-8 border-t border-slate-100 bg-slate-50/50">
              <button
                onClick={() => setShowModal(false)}
                className="px-6 py-3 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={isSubmitting}
                className="px-8 py-3 bg-cyan-600 text-white font-black rounded-xl hover:bg-cyan-700 transition-all shadow-lg shadow-cyan-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <PlusCircle size={18} />
                    Create Project
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
