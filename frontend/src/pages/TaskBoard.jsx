import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getProjects } from "../services/projectService";
import {
  fetchTasks,
  createTask as apiCreateTask,
  updateTask as apiUpdateTask,
  updateTaskStatus,
} from "../services/taskService";
import {
  Plus,
  Filter,
  Folder,
  User,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Calendar,
} from "lucide-react";

const getCurrentUser = () => {
  try { return JSON.parse(localStorage.getItem("authUser") || "null"); }
  catch { return null; }
};

const canCreateTask = (role) => role === "Admin" || role === "Manager";
const canDeleteTask = (role) => role === "Admin" || role === "Manager";
const canMoveTask = (role, taskAssignedTo, currentUserName) => {
  if (role === "Admin" || role === "Manager") return true;
  const name = typeof taskAssignedTo === "object" ? taskAssignedTo?.name : taskAssignedTo;
  return name === currentUserName;
};

const COLUMNS = [
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "In Progress" },
  { id: "done", label: "Done" },
];

const COL_STYLE = {
  todo:        { dot: "bg-slate-400",   badge: "bg-slate-100 text-slate-600",   border: "border-t-slate-400" },
  in_progress: { dot: "bg-blue-500",    badge: "bg-blue-100 text-blue-700",     border: "border-t-blue-500" },
  done:        { dot: "bg-emerald-500", badge: "bg-emerald-100 text-emerald-700", border: "border-t-emerald-500" },
};

const PRIORITY_STYLE = {
  high:   "bg-red-100 text-red-700",
  High:   "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  Medium: "bg-amber-100 text-amber-700",
  low:    "bg-slate-100 text-slate-500",
  Low:    "bg-slate-100 text-slate-500",
  urgent: "bg-red-200 text-red-800",
};

// ── Modal is defined OUTSIDE the component so it never remounts on re-render ──
const TaskModal = ({ title, form, onChange, onSubmit, onClose, submitLabel, projects, users, userRole, currentUserId }) => (
  <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
      {/* Modal header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Modal body */}
      <div className="px-6 py-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Task Title *</label>
          <input
            type="text" name="title" value={form.title} onChange={onChange}
            placeholder="Enter task title"
            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder:text-slate-400"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Description</label>
          <textarea
            name="description" value={form.description} onChange={onChange}
            placeholder="What needs to be done?" rows={3}
            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none placeholder:text-slate-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Priority</label>
            <select name="priority" value={form.priority} onChange={onChange}
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
              <option value="high">🔴 High</option>
              <option value="medium">🟡 Medium</option>
              <option value="low">🟢 Low</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Due Date</label>
            <input type="date" name="dueDate" value={form.dueDate} onChange={onChange}
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Project</label>
          <select name="projectId" value={form.projectId} onChange={onChange}
            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
            <option value="">Select a project</option>
            {projects.map((p) => (
              <option key={p._id || p.id} value={p._id || p.id}>{p.title}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Assign To</label>
          <select name="assignedTo" value={form.assignedTo} onChange={onChange}
            className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
            <option value="">Select a team member</option>
            {users.filter((u) => {
              if ((u._id || u.id) === currentUserId) return false; // exclude self
              if (u.role === "Admin") return false;
              if (userRole === "Manager" && u.role === "Manager") return false;
              return true;
            }).map((u) => (
              <option key={u._id || u.id} value={u._id || u.id}>{u.name} — {u.role}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Modal footer */}
      <div className="flex gap-3 px-6 py-4 border-t border-slate-100">
        <button onClick={onSubmit}
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold transition-colors">
          {submitLabel}
        </button>
        <button onClick={onClose}
          className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-sm font-semibold transition-colors">
          Cancel
        </button>
      </div>
    </div>
  </div>
);

const TaskBoard = () => {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const userRole = currentUser?.role || "Employee";
  const userName = currentUser?.name || currentUser?.email || "You";

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [selectedProject, setSelectedProject] = useState("all");

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [newTaskForm, setNewTaskForm] = useState({
    title: "", description: "", priority: "medium",
    projectId: "", assignedTo: "", dueDate: "",
  });

  useEffect(() => {
    const loadData = async () => {
      const taskResult = await fetchTasks();
      if (taskResult.success && taskResult.data?.length > 0) {
        setTasks(taskResult.data.map((t) => ({
          id: t._id,
          title: t.title,
          description: t.description || "",
          status: t.status || "todo",
          priority: t.priority || "medium",
          assignedTo: t.assignedTo?.name || t.assignedTo?.email || t.assignedTo || "Unassigned",
          assignedToId: (t.assignedTo?._id || t.assignedTo || "").toString(),
          createdById: (t.createdBy?._id || t.createdBy || "").toString(),
          projectId: (t.project?._id || t.project || "").toString(),
          projectName: t.project?.title || "",
          dueDate: t.dueDate || "",
          manager: t.project?.managerId?.name || t.project?.managerId?.email || "No Manager",
          managerId: t.project?.managerId?._id || t.project?.managerId || "",
        })));
      } else {
        setTasks([]); // empty — no tasks in DB yet
      }
      const projectList = await getProjects();
      setProjects(projectList);
      try {
        const token = localStorage.getItem("authToken");
        const res = await fetch("http://localhost:5000/api/users", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (Array.isArray(data.users)) setUsers(data.users);
        else if (Array.isArray(data)) setUsers(data);
      } catch {}
    };
    loadData();
  }, []);

  const currentUserId = currentUser?.id || currentUser?._id || "";

  const roleFiltered = (userRole === "Employee" || userRole === "Intern")
    ? tasks.filter((t) => {
        const assignedVal = typeof t.assignedTo === "object" ? t.assignedTo?.name : t.assignedTo;
        return assignedVal === userName
          || assignedVal === currentUser?.email
          || assignedVal === currentUserId
          || t.assignedToId === currentUserId;
      })
    : tasks; // Admins and Managers see all tasks (backend already filters by role)

  const filteredTasks = roleFiltered
    .filter((t) => {
      if (selectedProject === "all") return true;
      const taskProjId = (t.projectId || "").toString();
      const selProjId = selectedProject.toString();
      return taskProjId === selProjId;
    })
    .filter((t) => {
      const matchSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchFilter = selectedFilter === "all" || t.status === selectedFilter;
      return matchSearch && matchFilter;
    });

  const moveTask = async (taskId, newStatus) => {
    setTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, status: newStatus } : t));
    await updateTaskStatus(taskId, newStatus);
  };

  const getProjectName = (projectId) => {
    const p = projects.find((p) => (p._id || p.id) === projectId);
    return p ? p.title : "";
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setNewTaskForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateTask = async () => {
    if (!newTaskForm.title.trim()) { alert("Please enter a task title"); return; }
    const result = await apiCreateTask({
      title: newTaskForm.title,
      description: newTaskForm.description,
      project: newTaskForm.projectId || projects[0]?._id || projects[0]?.id,
      assignedTo: newTaskForm.assignedTo,
      priority: newTaskForm.priority,
      dueDate: newTaskForm.dueDate || new Date().toISOString(),
    });
    if (result.success) {
      const t = result.task;
      // Look up the assigned user's name from the users list
      const assignedUser = users.find((u) => (u._id || u.id) === newTaskForm.assignedTo);
      setTasks((prev) => [...prev, {
        id: t._id, title: t.title, description: t.description || "",
        status: t.status || "todo", priority: t.priority || "medium",
        assignedTo: assignedUser?.name || t.assignedTo?.name || t.assignedTo || "Unassigned",
        assignedToId: newTaskForm.assignedTo,
        projectId: (t.project?._id || t.project || "").toString(),
        projectName: projects.find((p) => (p._id || p.id) === newTaskForm.projectId)?.title || "",
        dueDate: t.dueDate || "",
      }]);
      alert("Task created successfully!");
    } else {
      alert("Failed to create task: " + (result.message || "Unknown error") + "\n\nMake sure you selected a real project and assigned to a real user.");
    }
    setNewTaskForm({ title: "", description: "", priority: "medium", projectId: "", assignedTo: "", dueDate: "" });
    setShowNewTaskModal(false);
  };

  const handleUpdateTask = async () => {
    if (!editingTask) return;
    await apiUpdateTask(editingTask.id, newTaskForm);
    setTasks((prev) => prev.map((t) => t.id === editingTask.id ? { ...editingTask, ...newTaskForm } : t));
    setEditingTask(null);
    setNewTaskForm({ title: "", description: "", priority: "medium", projectId: "", assignedTo: "", dueDate: "" });
    setShowEditTaskModal(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <main className="min-h-screen transition-all duration-300 ease-in-out pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
        <div className="mb-6 bg-white rounded-3xl border border-slate-200 shadow-sm p-6">
          {/* Page header */}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] font-black text-slate-400">
                Tasks
              </p>
              <h1 className="mt-1 text-3xl font-black text-slate-900 tracking-tight">
                Task Board
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-500">
                {filteredTasks.length} tasks shown
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search tasks…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-64 max-w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-blue-500"
              />
              {canCreateTask(userRole) && (
                <button
                  onClick={() => setShowNewTaskModal(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" /> New Task
                </button>
              )}
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={13} />
                <select value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)}
                  className="pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700">
                  <option value="all">All Projects</option>
                  {projects.map((p) => (
                    <option key={p._id || p.id} value={p._id || p.id}>{p.title}</option>
                  ))}
                </select>
              </div>
              <select value={selectedFilter} onChange={(e) => setSelectedFilter(e.target.value)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700">
                <option value="all">All Status</option>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={() => {
                const a = document.createElement("a");
                a.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filteredTasks, null, 2));
                a.download = "tasks.json"; a.click();
              }} className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 bg-white transition-colors">
                <Download className="w-4 h-4" /> Export
              </button>
            </div>
          </div>
        </div>

        {/* ── Kanban ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const cs = COL_STYLE[col.id];
            return (
              <div key={col.id} className={`bg-white rounded-2xl border-t-4 ${cs.border} border border-slate-200 shadow-sm flex flex-col`}>
                {/* Column header */}
                <div className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${cs.dot}`}></div>
                    <span className="font-bold text-slate-700 text-sm">{col.label}</span>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${cs.badge}`}>{colTasks.length}</span>
                </div>

                {/* Task cards */}
                <div className="px-3 pb-3 flex flex-col gap-2.5 flex-1 min-h-[180px]">
                  {colTasks.length === 0 && (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-gray-300 text-xs">No tasks here</p>
                    </div>
                  )}
                  {colTasks.map((task) => (
                    <div key={task.id}
                      onClick={() => navigate(`/tasks/${task.id}`)}
                      className="bg-white border border-slate-200 rounded-2xl p-4 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all group">
                      {/* Title */}
                      <p className="font-semibold text-gray-800 text-sm mb-2.5 group-hover:text-blue-600 transition-colors leading-snug">
                        {task.title}
                      </p>

                      {/* Project */}
                      {(task.projectName || getProjectName(task.projectId)) && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <Folder size={11} className="text-gray-400 shrink-0" />
                          <span className="text-xs text-gray-500 truncate">
                            {task.projectName || getProjectName(task.projectId)}
                          </span>
                        </div>
                      )}

                      {/* Assignee */}
                      <div className="flex items-center gap-1.5 mb-2">
                        <div className="w-5 h-5 bg-gray-100 rounded-full flex items-center justify-center shrink-0">
                          <User size={10} className="text-gray-500" />
                        </div>
                        <span className="text-xs text-gray-500 truncate">
                          {typeof task.assignedTo === "object" ? task.assignedTo?.name : task.assignedTo}
                        </span>
                      </div>

                      {/* Manager */}
                      {task.manager && (
                        <div className="flex items-center gap-1.5 mb-3">
                          <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                            <User size={10} className="text-blue-600" />
                          </div>
                          <span className="text-xs text-blue-600 truncate">
                            Manager: {task.manager}
                          </span>
                        </div>
                      )}

                      {/* Due date */}
                      {task.dueDate && (
                        <div className="flex items-center gap-1.5 mb-3">
                          <Calendar
                            size={11}
                            className={`shrink-0 ${
                              task.status !== "done" &&
                              new Date(task.dueDate) < new Date()
                                ? "text-red-500"
                                : "text-gray-400"
                            }`}
                          />
                          <span
                            className={`text-xs ${
                              task.status !== "done" &&
                              new Date(task.dueDate) < new Date()
                                ? "text-red-500 font-semibold"
                                : "text-gray-400"
                            }`}
                          >
                            {new Date(task.dueDate).toLocaleDateString()}
                            {task.status !== "done" &&
                            new Date(task.dueDate) < new Date()
                              ? " · Overdue"
                              : ""}
                          </span>
                        </div>
                      )}

                      {/* Footer: priority + move buttons */}
                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${PRIORITY_STYLE[task.priority] || PRIORITY_STYLE.low}`}>
                          {task.priority?.charAt(0).toUpperCase() + task.priority?.slice(1)}
                        </span>
                        {canMoveTask(userRole, task.assignedTo, userName) && (
                          <div className="flex gap-1">
                            {col.id !== "todo" && (
                              <button
                                onClick={(e) => { e.stopPropagation(); moveTask(task.id, COLUMNS[COLUMNS.findIndex(c => c.id === col.id) - 1].id); }}
                                className="p-1 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-md transition-colors"
                                title="Move back">
                                <ChevronLeft size={13} />
                              </button>
                            )}
                            {col.id !== "done" && (
                              <button
                                onClick={(e) => { e.stopPropagation(); moveTask(task.id, COLUMNS[COLUMNS.findIndex(c => c.id === col.id) + 1].id); }}
                                className="p-1 bg-blue-100 hover:bg-blue-200 text-blue-600 rounded-md transition-colors"
                                title="Move forward">
                                <ChevronRight size={13} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </main>

      {/* ── Modals ── */}
      {showNewTaskModal && (
        <TaskModal
          title="Create New Task"
          form={newTaskForm}
          onChange={handleFormChange}
          onSubmit={handleCreateTask}
          onClose={() => { setShowNewTaskModal(false); setNewTaskForm({ title: "", description: "", priority: "medium", projectId: "", assignedTo: "", dueDate: "" }); }}
          submitLabel="Create Task"
          projects={projects}
          users={users}
          userRole={userRole}
          currentUserId={currentUser?.id || currentUser?._id || ""}
        />
      )}

      {showEditTaskModal && (
        <TaskModal
          title="Edit Task"
          form={newTaskForm}
          onChange={handleFormChange}
          onSubmit={handleUpdateTask}
          onClose={() => { setShowEditTaskModal(false); setEditingTask(null); }}
          submitLabel="Update Task"
          projects={projects}
          users={users}
          userRole={userRole}
          currentUserId={currentUser?.id || currentUser?._id || ""}
        />
      )}
    </div>
  );
};

export default TaskBoard;
