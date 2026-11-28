import React, { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Target,
  CheckCircle,
  X,
  PlusCircle,
} from "lucide-react";

const ManagerDashboard = () => {
  const [authUser, setAuthUser] = useState(null);

  // Real data states
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    completionRate: 0,
  });
  const [teamMembers, setTeamMembers] = useState([]);

  // Project creation state
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newProject, setNewProject] = useState({
    title: "",
    description: "",
    status: "active",
    manager: "",
    deadline: "",
    priority: "medium",
  });

  // Task creation state
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    priority: "medium",
    deadline: "",
    assignedTo: "",
    project: "",
  });


  // Fetch real data from API
  const fetchProjects = useCallback(
    async (currentUser = authUser) => {
      try {
        const token = localStorage.getItem("authToken");
        const response = await fetch("http://localhost:5000/api/projects", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();

        if (response.ok && data.success && Array.isArray(data.projects)) {
          const storedUser = currentUser || JSON.parse(localStorage.getItem("authUser") || "{}");
          const userId = storedUser?.id || storedUser?._id;

          // createdBy / managerId come back as populated objects, so compare ids
          const idOf = (value) =>
            value && typeof value === "object" ? value._id || value.id : value;

          const filteredProjects = data.projects.filter(
            (project) =>
              idOf(project.createdBy) === userId ||
              idOf(project.managerId) === userId,
          );
          setProjects(filteredProjects);
        }
      } catch (err) {
        console.error("Error fetching projects:", err);
      }
    },
    [authUser],
  );

  const fetchStats = useCallback(async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(
        "http://localhost:5000/api/dashboard/stats",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await response.json();

      if (response.ok && data.success && data.stats) {
        setStats(data.stats);
      }
    } catch (err) {
      console.error("Error fetching dashboard stats:", err);
    }
  }, []);

  const fetchTeamMembers = useCallback(async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(
        "http://localhost:5000/api/dashboard/tasks-per-user",
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await response.json();

      if (response.ok && data.success && Array.isArray(data.tasksPerUser)) {
        setTeamMembers(data.tasksPerUser);
      }
    } catch (err) {
      console.error("Error fetching team members:", err);
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch("http://localhost:5000/api/tasks", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (response.ok && data.success && Array.isArray(data.tasks)) {
        setTasks(data.tasks);
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error("Error fetching tasks:", err);
      setTasks([]);
    }
  }, []);

  // Project creation handlers
  const handleCreateProject = async () => {
    if (!newProject.title.trim()) {
      alert("Please enter a project title");
      return;
    }

    if (!authUser?.id) {
      alert("User authentication required. Please log in again.");
      return;
    }

    if (!newProject.deadline) {
      alert("Please select a deadline for the project");
      return;
    }

    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch("http://localhost:5000/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newProject.title.trim(),
          description: newProject.description.trim(),
          deadline: newProject.deadline,
          managerId: authUser.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create project");
      }

      // Refresh projects list
      fetchProjects();
      fetchStats();

      // Reset form
      setNewProject({
        title: "",
        description: "",
        status: "active",
        manager: "",
        deadline: "",
        priority: "medium",
      });

      // Close modal
      setShowProjectModal(false);

      alert(`Project "${data.project.title}" created successfully!`);
    } catch (error) {
      console.error("Error creating project:", error);
      alert(error.message || "Failed to create project. Please try again.");
    }
  };

  const handleProjectInputChange = (e) => {
    const { name, value } = e.target;
    setNewProject((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Task creation handlers
  const handleCreateTask = async () => {
    if (!newTask.title.trim()) {
      alert("Please enter a task title");
      return;
    }
    if (!newTask.assignedTo) {
      alert("Please select a team member to assign the task to");
      return;
    }
    if (!newTask.project) {
      alert("Please select a project for the task");
      return;
    }

    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch("http://localhost:5000/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newTask.title.trim(),
          description: newTask.description.trim() || "No description provided",
          priority: newTask.priority,
          dueDate: newTask.deadline,
          assignedTo: newTask.assignedTo,
          project: newTask.project,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to create task");
      }

      // Refresh data
      fetchProjects();
      fetchStats();
      fetchTeamMembers();
      fetchTasks();

      // Reset form
      setNewTask({
        title: "",
        description: "",
        priority: "medium",
        deadline: "",
        assignedTo: "",
        project: "",
      });

      // Close modal
      setShowTaskModal(false);

      alert(`Task "${data.task.title}" created successfully!`);
    } catch (error) {
      console.error("Error creating task:", error);
      alert(error.message || "Failed to create task. Please try again.");
    }
  };

  const handleTaskInputChange = (e) => {
    const { name, value } = e.target;
    setNewTask((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  useEffect(() => {
    const storedUser = localStorage.getItem("authUser");
    if (storedUser) {
      setAuthUser(JSON.parse(storedUser));
    }
  }, []);

  useEffect(() => {
    if (!authUser) return;

    const loadData = async () => {
      await Promise.all([
        fetchProjects(authUser),
        fetchStats(),
        fetchTeamMembers(),
        fetchTasks(),
      ]);
    };

    loadData();
  }, [authUser, fetchProjects, fetchStats, fetchTeamMembers, fetchTasks]);


  const priorityRank = (priority) => {
    const value = (priority || "").toString().toLowerCase();
    if (value === "urgent") return 4;
    if (value === "high") return 3;
    if (value === "medium") return 2;
    if (value === "low") return 1;
    return 0;
  };

  const statusLabel = (status) => {
    const value = (status || "").toString().toLowerCase();
    if (value === "todo" || value === "pending") return "To Do";
    if (value === "in_progress" || value === "in progress") return "In Progress";
    if (value === "done" || value === "completed") return "Completed";
    return status;
  };

  const todayTasks = tasks
    .slice()
    .sort((a, b) => {
      const priorityDiff = priorityRank(b.priority) - priorityRank(a.priority);
      if (priorityDiff !== 0) return priorityDiff;
      const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
      const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
      return dateA - dateB;
    })
    .slice(0, 3);

  const statusColor = (status) => {
    const value = (status || "").toString().toLowerCase();
    if (value === "todo" || value === "pending") return "bg-slate-50 text-slate-700";
    if (value === "in_progress" || value === "in progress") return "bg-blue-50 text-blue-600";
    if (value === "done" || value === "completed") return "bg-green-50 text-green-600";
    return "bg-slate-50 text-slate-700";
  };

  const priorityLabel = (priority) => {
    const value = (priority || "").toString().toLowerCase();
    if (value === "urgent") return "Urgent";
    if (value === "high") return "High Priority";
    if (value === "medium") return "Medium Priority";
    if (value === "low") return "Low Priority";
    return "Normal";
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <main className="min-h-screen transition-all duration-300 ease-in-out pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
        {/* Header Section */}
        <div className="mb-10 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <LayoutDashboard size={36} className="text-cyan-600" />
              Manager Dashboard
            </h1>
            <p className="text-slate-500 font-bold mt-1">
              Team execution and delivery overview
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowProjectModal(true)}
              className="px-5 py-2.5 bg-cyan-600 text-white font-black rounded-xl hover:bg-cyan-700 transition-all shadow-lg shadow-cyan-100 flex items-center gap-2"
            >
              <PlusCircle size={18} />
              New Project
            </button>
            <button
              onClick={() => setShowTaskModal(true)}
              className="px-5 py-2.5 bg-slate-900 text-white font-black rounded-xl hover:bg-blue-700 transition-all flex items-center gap-2"
            >
              <PlusCircle size={18} />
              Assign Task
            </button>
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
            title="Total Tasks"
            value={stats.totalTasks}
            icon={<Target size={24} />}
            color="text-emerald-600"
            bg="bg-emerald-50"
          />
          <StatCard
            title="Pending Tasks"
            value={stats.pendingTasks}
            icon={<CheckCircle size={24} />}
            color="text-amber-600"
            bg="bg-amber-50"
          />
          <StatCard
            title="Completion Rate"
            value={`${stats.completionRate}%`}
            icon={<Users size={24} />}
            color="text-purple-600"
            bg="bg-purple-50"
          />
        </div>

        {/* TODAY'S WORK */}
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden mb-8">
          <div className="p-8 border-b border-slate-100">
            <h2 className="font-black text-slate-900 text-2xl tracking-tight">
              Today's Work
            </h2>
          </div>
          <div className="p-8">
            <div className="space-y-4">
              {todayTasks.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-slate-500">
                  No work items available.
                </div>
              ) : (
                todayTasks.map((task) => (
                  <div
                    key={task._id || task.id}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-xl"
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            task.status?.toString().toLowerCase().includes("done")
                              ? "bg-green-500"
                              : task.status?.toString().toLowerCase().includes("in_progress") || task.status?.toString().toLowerCase().includes("in progress")
                              ? "bg-blue-500"
                              : "bg-red-500"
                          }`}
                        />
                        <span className="text-slate-700 font-medium">
                          {task.title || "Untitled task"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {task.project?.title ? `${task.project.title} · ` : ""}
                        {priorityLabel(task.priority)}
                      </p>
                    </div>
                    <span className={`px-3 py-1 text-xs font-black uppercase tracking-widest rounded-lg ${statusColor(task.status)}`}>
                      {statusLabel(task.status)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* CREATE PROJECT MODAL */}
        {showProjectModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[calc(100vh-4rem)] overflow-hidden">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 md:p-8 border-b border-slate-100">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Create New Project
                  </h2>
                  <p className="text-slate-500 font-medium mt-1">
                    Initialize a new project and assign team members
                  </p>
                </div>
                <button
                  onClick={() => setShowProjectModal(false)}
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
                      {authUser?.name || "Current Manager"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-[10px] uppercase tracking-widest font-black text-slate-400 mb-1">
                      Project manager
                    </p>
                    <p className="text-sm font-bold text-slate-700">
                      {authUser?.name || "Current Manager"} (Self-managed)
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Project Title
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={newProject.title}
                    onChange={handleProjectInputChange}
                    placeholder="Enter project title..."
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all border-slate-200 focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Project Description
                  </label>
                  <textarea
                    name="description"
                    value={newProject.description}
                    onChange={handleProjectInputChange}
                    placeholder="Enter project description..."
                    rows="3"
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all resize-none min-h-[120px] border-slate-200 focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Priority
                  </label>
                  <select
                    name="priority"
                    value={newProject.priority}
                    onChange={handleProjectInputChange}
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all appearance-none border-slate-200 focus:border-cyan-500"
                  >
                    <option value="">Select Priority</option>
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Project Deadline
                  </label>
                  <input
                    type="date"
                    name="deadline"
                    value={newProject.deadline}
                    onChange={handleProjectInputChange}
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all border-slate-200 focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-4 p-8 border-t border-slate-100 bg-slate-50/50">
                <button
                  onClick={() => setShowProjectModal(false)}
                  className="px-6 py-3 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateProject}
                  className="px-8 py-3 bg-cyan-600 text-white font-black rounded-xl hover:bg-cyan-700 transition-all shadow-lg shadow-cyan-100 flex items-center gap-2"
                >
                  Create Project
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CREATE TASK MODAL */}
        {showTaskModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-[2rem] shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[calc(100vh-4rem)] overflow-hidden">
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 md:p-8 border-b border-slate-100">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                    Assign New Task
                  </h2>
                  <p className="text-slate-500 font-medium mt-1">
                    Create and assign a task to team members
                  </p>
                </div>
                <button
                  onClick={() => setShowTaskModal(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <X size={24} className="text-slate-400" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 md:p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-18rem)]">
                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Task Title
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={newTask.title}
                    onChange={handleTaskInputChange}
                    placeholder="Enter task title..."
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all border-slate-200 focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Task Description
                  </label>
                  <textarea
                    name="description"
                    value={newTask.description}
                    onChange={handleTaskInputChange}
                    placeholder="Enter task description..."
                    rows="3"
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all resize-none min-h-[120px] border-slate-200 focus:border-cyan-500"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Priority
                  </label>
                  <select
                    name="priority"
                    value={newTask.priority}
                    onChange={handleTaskInputChange}
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all appearance-none border-slate-200 focus:border-cyan-500"
                  >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Project
                  </label>
                  <select
                    name="project"
                    value={newTask.project}
                    onChange={handleTaskInputChange}
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all appearance-none border-slate-200 focus:border-cyan-500"
                  >
                    <option value="">Select Project</option>
                    {projects.map((project) => (
                      <option key={project._id} value={project._id}>
                        {project.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Assign To
                  </label>
                  <select
                    name="assignedTo"
                    value={newTask.assignedTo}
                    onChange={handleTaskInputChange}
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all appearance-none border-slate-200 focus:border-cyan-500"
                  >
                    <option value="">Assign to Team Member</option>
                    {teamMembers
                      .filter((member) => member.role !== "Admin" && member.role !== "Manager")
                      .map((member) => (
                        <option key={member.userId} value={member.userId}>
                          {member.name} ({member.email})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-black uppercase text-slate-600 tracking-wider">
                    Task Deadline
                  </label>
                  <input
                    type="date"
                    name="deadline"
                    value={newTask.deadline}
                    onChange={handleTaskInputChange}
                    className="w-full p-4 bg-slate-50 border-2 rounded-xl outline-none font-medium transition-all border-slate-200 focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-4 p-8 border-t border-slate-100 bg-slate-50/50">
                <button
                  onClick={() => setShowTaskModal(false)}
                  className="px-6 py-3 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateTask}
                  className="px-8 py-3 bg-cyan-600 text-white font-black rounded-xl hover:bg-cyan-700 transition-all shadow-lg shadow-cyan-100 flex items-center gap-2"
                >
                  Assign Task
                </button>
              </div>
            </div>
          </div>
        )}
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

export default ManagerDashboard;
