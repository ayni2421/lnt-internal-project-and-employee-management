import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  fetchTaskById,
  updateTask as apiUpdateTask,
  deleteTask as apiDeleteTask,
  fetchComments,
  addComment as apiAddComment,
} from "../services/taskService";
import {
  ArrowLeft,
  MessageSquare,
  Trash2,
  Shield,
  User,
  Calendar,
} from "lucide-react";

// Get current user from localStorage
const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("authUser") || "null");
  } catch (error) {
    return null;
  }
};

// Role-based helpers
const canDeleteTask = (role) => role === "Admin" || role === "Manager";
const canEditTask = (role, taskAssignedTo, currentUserName) => {
  if (role === "Admin" || role === "Manager") return true;
  return taskAssignedTo === currentUserName;
};
const canFullEditTask = (role) => role === "Admin" || role === "Manager";

// Check if user has access to view a task — backend enforces real access control;
// this is a client-side hint only. Admins and Managers pass through unconditionally.
const checkTaskAccess = (userRole, task, userName, currentUserId) => {
  if (userRole === "Admin" || userRole === "Manager") return true;
  // Employees/Interns can only view tasks assigned to them
  return task.assignedTo === userName || task.assignedToId === currentUserId;
};

const PRIORITY_STYLES = {
  high:   "bg-red-100 text-red-700",
  High:   "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  Medium: "bg-amber-100 text-amber-700",
  low:    "bg-slate-100 text-slate-600",
  Low:    "bg-slate-100 text-slate-600",
  urgent: "bg-red-200 text-red-800",
};

const STATUS_STYLES = {
  todo: "bg-slate-100 text-slate-600",
  in_progress: "bg-amber-100 text-amber-700",
  done: "bg-emerald-100 text-emerald-700",
};

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

const TaskDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentUser = getCurrentUser();
  const userRole = currentUser?.role || "Employee";
  const userName = currentUser?.name || currentUser?.email || "You";
  const currentUserId = currentUser?.id || currentUser?._id || "";

  const [task, setTask] = useState(null);
  const [loadingTask, setLoadingTask] = useState(true);

  // Load task from real API, fallback to localStorage/mock
  useEffect(() => {
    const loadTask = async () => {
      setLoadingTask(true);
      const result = await fetchTaskById(id);
      if (result.success) {
        const t = result.data;
        const normalized = {
          id: t._id,
          title: t.title,
          description: t.description || "",
          status: t.status || "todo",
          priority: t.priority || "medium",
          assignedTo:
            t.assignedTo?.name ||
            t.assignedTo?.email ||
            t.assignedTo ||
            "Unassigned",
          assignedToId: (t.assignedTo?._id || t.assignedTo || "").toString(),
          createdBy:
            t.createdBy?.name ||
            t.createdBy?.email ||
            t.createdBy ||
            "Unknown",
          createdById: (t.createdBy?._id || t.createdBy || "").toString(),
          projectId: t.project?._id || t.project || "",
          projectName: t.project?.title || "",
          dueDate: t.dueDate || "",
        };
        setTask(normalized);
        setEditForm({
          title: normalized.title,
          description: normalized.description,
          priority: normalized.priority,
          status: normalized.status,
        });

        // Access control check
        const hasAccess = checkTaskAccess(userRole, normalized, userName, currentUserId);
        if (!hasAccess) {
          alert("You don't have permission to view this task");
          navigate("/tasks");
          return;
        }
      } else {
        // Fallback to localStorage
        const saved = localStorage.getItem("tasks");
        const localTasks = saved ? JSON.parse(saved) : [];
        const found = localTasks.find(
          (t) => t.id === Number(id) || t.id === id,
        );
        setTask(found || null);
        if (found)
          setEditForm({
            title: found.title,
            description: found.description,
            priority: found.priority,
            status: found.status,
          });
      }
      setLoadingTask(false);
    };
    loadTask();
  }, [id, navigate, userName, userRole, currentUserId]);

  const [activeTab, setActiveTab] = useState("overview");

  const [comment, setComment] = useState("");
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [activityHistory, setActivityHistory] = useState([]);

  // Edit mode states
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    priority: task?.priority || "medium",
    status: task?.status || "todo",
  });

  // Load comments from real API
  useEffect(() => {
    if (!id) return;
    const loadComments = async () => {
      const result = await fetchComments(id);
      if (result.success && result.data.length > 0) {
        const normalized = result.data.map((c) => ({
          id: c._id,
          author: c.user?.name || "User",
          text: c.text,
          time: new Date(c.createdAt).toLocaleDateString(),
        }));
        setComments(normalized);
      }
    };
    loadComments();

    setAttachments([]);
    setActivityHistory([
      { id: 1, action: "Task loaded", user: "System", time: "Just now" },
    ]);
  }, [id]);

  // Toggle edit mode
  const handleEditToggle = () => {
    if (isEditing) {
      // Cancel - reset form
      setEditForm({
        title: task?.title || "",
        description: task?.description || "",
        priority: task?.priority || "medium",
        status: task?.status || "todo",
      });
    }
    setIsEditing(!isEditing);
  };

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Save task updates
  const handleSaveTask = async () => {
    const payload = canFullEditTask(userRole)
      ? editForm
      : { status: editForm.status };
    const result = await apiUpdateTask(id, payload);
    if (!result?.success) {
      alert(result?.message || "Failed to update task");
      return;
    }
    setTask((prev) => ({ ...prev, ...payload }));
    alert("Task updated successfully!");
    setIsEditing(false);
  };

  // Delete task
  const handleDeleteTask = async () => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      await apiDeleteTask(id);
      alert(`Task deleted successfully!`);
      navigate("/tasks");
    }
  };

  if (loadingTask) {
    return (
      <div className="p-8 text-center text-slate-500">Loading task...</div>
    );
  }

  if (!task) {
    return (
      <div className="p-8 text-center text-slate-500">
        Task not found.{" "}
        <button
          onClick={() => navigate("/tasks")}
          className="text-blue-900 underline"
        >
          Back to Board
        </button>
      </div>
    );
  }

  const handleAddComment = async () => {
    if (!comment.trim()) return;
    const result = await apiAddComment(id, comment);
    const newComment = result._id
      ? {
          id: result._id,
          text: result.text,
          author: result.user?.name || "You",
          time: "Just now",
        }
      : { id: Date.now(), text: comment, author: "You", time: "Just now" };
    setComments((prev) => [...prev, newComment]);
    setComment("");
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <main className="min-h-screen transition-all duration-300 ease-in-out pt-16 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8">
        <button
          onClick={() => navigate("/tasks")}
          className="mb-6 inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 font-bold"
        >
          <ArrowLeft size={18} />
          Back to Task Board
        </button>

        <div className="mb-6">
          <p className="text-[10px] uppercase tracking-[0.25em] font-black text-slate-400">
            Task
          </p>
          <h1 className="mt-1 text-3xl font-black text-slate-900 tracking-tight">
            {task?.title}
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            {task?.projectName ? `Project: ${task.projectName}` : " "}
          </p>
        </div>
        {/* Task Navigation Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {["overview", "comments", "attachments", "history"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm capitalize ${
                    activeTab === tab
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Task Info Card - Edit or View Mode */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 mb-6">
          {/* Header with Edit/Save buttons */}
          <div className="flex justify-between items-center mb-4">
            {isEditing ? (
              <input
                type="text"
                name="title"
                value={editForm.title}
                onChange={handleInputChange}
                disabled={!canFullEditTask(userRole)}
                className="text-2xl font-bold text-gray-800 border border-gray-300 rounded-lg px-3 py-2 w-full mr-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Task title"
              />
            ) : (
              <h1 className="text-2xl font-bold text-gray-800">
                {task?.title}
              </h1>
            )}

            <div className="flex gap-2 items-center">
              {/* Role Badge */}
              <div
                className={`flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-black mr-2 ${
                  userRole === "Admin"
                    ? "bg-purple-100 text-purple-700"
                    : userRole === "Manager"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-gray-100 text-gray-600"
                }`}
              >
                {userRole === "Admin" && <Shield size={16} />}
                {(userRole === "Manager" || userRole === "Employee" || userRole === "Intern") && (
                  <User size={16} />
                )}
                <span>{userRole}</span>
              </div>

              {isEditing ? (
                <>
                  <button
                    onClick={handleSaveTask}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-colors"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleEditToggle}
                    className="bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-300 transition-colors"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  {canEditTask(userRole, task.assignedTo, userName) && (
                    <button
                      onClick={handleEditToggle}
                    className="bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-black hover:bg-blue-700 transition-colors"
                    >
                      Edit Task
                    </button>
                  )}
                  {canDeleteTask(userRole) && (
                    <button
                      onClick={handleDeleteTask}
                    className="bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-black hover:bg-red-700 transition-colors flex items-center gap-2"
                    >
                      <Trash2 size={16} />
                      Delete Task
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Priority and Status */}
          <div className="flex flex-wrap gap-3 mb-4">
            {isEditing ? (
              <>
                <select
                  name="priority"
                  value={editForm.priority}
                  onChange={handleInputChange}
                  disabled={!canFullEditTask(userRole)}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
                <select
                  name="status"
                  value={editForm.status}
                  onChange={handleInputChange}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </>
            ) : (
              <>
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.low}`}
                >
                  Priority: {task.priority}
                </span>
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full ${STATUS_STYLES[task.status] || STATUS_STYLES.todo}`}
                >
                  Status: {STATUS_LABELS[task.status] || task.status}
                </span>
              </>
            )}
          </div>

          {/* Assigned and Project Info */}
          <p className="text-slate-500 text-sm mb-1">
            Manager/Assigned by:{" "}
            <span className="font-medium text-slate-700">
              {task.createdBy}
            </span>
          </p>
          <p className="text-slate-500 text-sm mb-1">
            Assigned to:{" "}
            <span className="font-medium text-slate-700">
              {task.assignedTo}
            </span>
          </p>
          {task.dueDate && (
            <p className="text-slate-500 text-sm flex items-center gap-2">
              <Calendar size={14} className="text-slate-400" />
              Due {new Date(task.dueDate).toLocaleDateString()}
            </p>
          )}

          {/* Description */}
          <div className="mt-4">
            <h3 className="font-semibold text-slate-700 mb-1">Description</h3>
            {isEditing ? (
              <textarea
                name="description"
                value={editForm.description}
                onChange={handleInputChange}
                disabled={!canFullEditTask(userRole)}
                rows="4"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-900/20 resize-vertical"
                placeholder="Task description..."
              />
            ) : (
              <p className="text-slate-600 text-sm">
                {task.description || "No description provided."}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {activeTab === "overview" && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs uppercase tracking-[0.25em] text-slate-400 font-black">Assigned To</h3>
                    <p className="mt-2 text-sm font-medium text-slate-700">{task.assignedTo}</p>
                  </div>
                  <div>
                    <h3 className="text-xs uppercase tracking-[0.25em] text-slate-400 font-black">Project</h3>
                    <p className="mt-2 text-sm font-medium text-slate-700">{task.projectName || "Unassigned"}</p>
                  </div>
                  <div>
                    <h3 className="text-xs uppercase tracking-[0.25em] text-slate-400 font-black">Due Date</h3>
                    <p className="mt-2 text-sm font-medium text-slate-700">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"}</p>
                  </div>
                </div>
                <div>
                  <h3 className="text-xs uppercase tracking-[0.25em] text-slate-400 font-black">Description</h3>
                  <p className="mt-2 text-sm text-slate-600">{task.description || "No description provided."}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "comments" && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">
              <h2 className="font-bold text-slate-700 flex items-center gap-2 mb-4">
                <MessageSquare size={18} />
                Comments
              </h2>

              <div className="flex flex-col gap-3 mb-4">
                {comments.length === 0 ? (
                  <p className="text-slate-400 text-sm">No comments yet. Be the first to comment.</p>
                ) : (
                  comments.map((c) => (
                    <div key={c.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-slate-700">{c.author}</span>
                        <span className="text-xs text-slate-400">{c.time}</span>
                      </div>
                      <p className="text-sm text-slate-600">{c.text}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <input
                  type="text"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                  placeholder="Write a comment..."
                  className="flex-1 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={handleAddComment}
                  className="bg-slate-900 text-white px-4 py-3 rounded-2xl text-sm font-black hover:bg-blue-700 transition-colors"
                >
                  Post
                </button>
              </div>
            </div>
          )}

          {activeTab === "attachments" && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">
              <h2 className="font-bold text-slate-700 mb-4">Attachments</h2>
              {attachments.length === 0 ? (
                <div className="text-slate-400 text-sm">No attachments uploaded yet.</div>
              ) : (
                attachments.map((file) => (
                  <div key={file.id} className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{file.name}</p>
                      <p className="text-xs text-slate-500">{file.size}</p>
                    </div>
                    <button className="text-blue-700 text-sm font-semibold">Download</button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "history" && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">
              <h2 className="font-bold text-slate-700 mb-4">Activity History</h2>
              {activityHistory.length === 0 ? (
                <div className="text-slate-400 text-sm">No activity recorded yet.</div>
              ) : (
                <div className="space-y-3">
                  {activityHistory.map((item) => (
                    <div key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <p className="text-sm text-slate-700 font-semibold">{item.action}</p>
                      <p className="text-xs text-slate-500">{item.user} · {item.time}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        </div>
      </main>
    </div>
  );
};

export default TaskDetails;
