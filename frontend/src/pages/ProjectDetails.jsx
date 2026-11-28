import React, { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  Users,
  CheckCircle2,
  Clock,
  Loader2,
  PlusCircle,
  X,
  Pencil,
  UserPlus,
  Trash2,
} from "lucide-react";

const ProjectDetails = () => {
  const { id } = useParams(); // This is now the MongoDB _id string
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskSubmitting, setTaskSubmitting] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [managers, setManagers] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [membersSubmitting, setMembersSubmitting] = useState(false);
  const [memberToAdd, setMemberToAdd] = useState("");
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    assignedTo: "",
    priority: "medium",
    dueDate: "",
  });
  const [editProject, setEditProject] = useState({
    title: "",
    description: "",
    deadline: "",
    status: "Active",
    managerId: "",
  });

  const fetchTasks = async (token) => {
    const tasksRes = await fetch(`http://localhost:5000/api/tasks/project/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    const tasksData = await tasksRes.json();
    setTasks(tasksData.tasks || []);
  };

  const fetchProject = async (token) => {
    const projectRes = await fetch(`http://localhost:5000/api/projects/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    const projectData = await projectRes.json();
    setProject(projectData.project);
  };

  const fetchManagers = async (token) => {
    // Determine current user role
    const currentUser = (() => {
      try { return JSON.parse(localStorage.getItem("authUser") || "null"); }
      catch { return null; }
    })();
    const isAdmin = currentUser?.role === "Admin";

    // Admin can assign Manager OR Admin as project manager
    // Manager can only assign other Managers (not Admins)
    const [resM, resA] = await Promise.all([
      fetch("http://localhost:5000/api/users?role=Manager", { headers: { Authorization: `Bearer ${token}` } }),
      isAdmin
        ? fetch("http://localhost:5000/api/users?role=Admin", { headers: { Authorization: `Bearer ${token}` } })
        : Promise.resolve({ json: async () => ({ success: true, users: [] }) }),
    ]);
    const [dataM, dataA] = await Promise.all([resM.json(), resA.json()]);
    const managersList = [
      ...(dataM?.success && Array.isArray(dataM.users) ? dataM.users : []),
      ...(dataA?.success && Array.isArray(dataA.users) ? dataA.users : []),
    ];
    setManagers(managersList);
  };

  const fetchAssignableUsers = async (token) => {
    const res = await fetch("http://localhost:5000/api/users", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    const users = data?.success && Array.isArray(data.users) ? data.users : [];
    // Exclude Admin accounts from being assigned tasks
    setAssignableUsers(users.filter((u) => u?.role !== "Admin"));
  };

  useEffect(() => {
    const fetchProjectData = async () => {
      try {
        const token = localStorage.getItem("authToken");
        const storedUser = JSON.parse(
          localStorage.getItem("authUser") || "null",
        );
        const isElevated =
          storedUser?.role === "Admin" || storedUser?.role === "Manager";

        // 1. Fetch specific project details
        await fetchProject(token);

        // Manager/admin-only lookups (employees would receive 403 here)
        if (isElevated) {
          await fetchManagers(token);
          await fetchAssignableUsers(token);
        }

        // 2. Fetch tasks associated with this project ID
        await fetchTasks(token);

        setLoading(false);
      } catch (err) {
        console.error("Error fetching project details:", err);
        setError("Could not find project or connection failed.");
        setLoading(false);
      }
    };

    fetchProjectData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <Loader2 className="animate-spin text-blue-900" size={40} />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="p-8 bg-slate-50 min-h-screen">
        <div className="flex justify-between items-center mb-6">
          <Link
            to="/projects"
            className="flex items-center text-slate-500 hover:text-blue-900 font-semibold transition-colors"
          >
            <ChevronLeft size={20} /> Back to Projects List
          </Link>
        </div>
        <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200">
          <h1 className="text-3xl font-bold text-blue-900 mb-4 font-black">
            Project not found
          </h1>
          <p className="text-slate-600">
            {error || "The project data is missing."}
          </p>
        </div>
      </div>
    );
  }

  const handleCreateTask = async () => {
    if (!newTask.title.trim() || !newTask.description.trim()) {
      alert("Title and description are required.");
      return;
    }
    if (!newTask.assignedTo) {
      alert("Please select an assignee.");
      return;
    }
    if (!newTask.dueDate) {
      alert("Please select a due date.");
      return;
    }

    try {
      setTaskSubmitting(true);
      const token = localStorage.getItem("authToken");
      const response = await fetch("http://localhost:5000/api/tasks", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: newTask.title.trim(),
          description: newTask.description.trim(),
          project: id,
          assignedTo: newTask.assignedTo,
          priority: newTask.priority,
          dueDate: newTask.dueDate,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to create task");
      }

      await fetchTasks(token);
      setNewTask({
        title: "",
        description: "",
        assignedTo: "",
        priority: "medium",
        dueDate: "",
      });
      setShowTaskModal(false);
    } catch (createTaskError) {
      alert(createTaskError.message || "Failed to create task");
    } finally {
      setTaskSubmitting(false);
    }
  };

  const openEditModal = () => {
    setEditProject({
      title: project.title || "",
      description: project.description || "",
      deadline: project.deadline
        ? new Date(project.deadline).toISOString().split("T")[0]
        : "",
      status: project.status || "Active",
      managerId: project.managerId?._id || "",
    });
    setShowEditModal(true);
  };

  const handleUpdateProject = async () => {
    if (!editProject.title.trim() || !editProject.description.trim()) {
      alert("Title and description are required.");
      return;
    }
    if (!editProject.deadline) {
      alert("Deadline is required.");
      return;
    }

    try {
      setEditSubmitting(true);
      const token = localStorage.getItem("authToken");
      const response = await fetch(`http://localhost:5000/api/projects/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: editProject.title.trim(),
          description: editProject.description.trim(),
          deadline: editProject.deadline,
          status: editProject.status,
          managerId: editProject.managerId,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update project");
      }

      await fetchProject(token);
      setShowEditModal(false);
    } catch (updateError) {
      alert(updateError.message || "Failed to update project");
    } finally {
      setEditSubmitting(false);
    }
  };

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("authUser") || "null");
    } catch {
      return null;
    }
  })();
  const canManageMembers =
    currentUser?.role === "Admin" || currentUser?.role === "Manager";

  const addMemberToProject = async () => {
    if (!memberToAdd) return;
    try {
      setMembersSubmitting(true);
      const token = localStorage.getItem("authToken");
      const res = await fetch(`http://localhost:5000/api/projects/${id}/members`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId: memberToAdd }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to add member");
      await fetchProject(token);
      setMemberToAdd("");
    } catch (e) {
      alert(e.message || "Failed to add member");
    } finally {
      setMembersSubmitting(false);
    }
  };

  const removeMemberFromProject = async (userId) => {
    if (!window.confirm("Remove this member from the project?")) return;
    try {
      setMembersSubmitting(true);
      const token = localStorage.getItem("authToken");
      const res = await fetch(
        `http://localhost:5000/api/projects/${id}/members/${userId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || "Failed to remove member");
      await fetchProject(token);
    } catch (e) {
      alert(e.message || "Failed to remove member");
    } finally {
      setMembersSubmitting(false);
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <Link
          to="/projects"
          className="flex items-center text-slate-500 hover:text-blue-900 font-semibold transition-colors"
        >
          <ChevronLeft size={20} /> Back to Projects List
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Main Info */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h1 className="text-3xl font-black text-blue-900">{project.title}</h1>
              {canManageMembers && (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-black uppercase tracking-wider text-white transition-colors hover:bg-blue-700"
                >
                  <Pencil size={14} />
                  Edit Project
                </button>
              )}
            </div>
            <p className="text-slate-600 leading-relaxed mb-6">
              {project.description}
            </p>

            <div className="flex gap-6 border-t pt-6">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">
                  Project Manager
                </p>
                <p className="font-bold text-slate-700">
                  {project.managerId?.name || "Unassigned"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">
                  Created By
                </p>
                <p className="font-bold text-slate-700">
                  {project.createdBy?.name || "Unknown"}
                </p>
              </div>
              <div className="ml-auto">
                <span
                  className={`px-4 py-1 rounded-full text-xs font-black uppercase ${
                    project.status === "Completed"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {project.status}
                </span>
              </div>
            </div>
          </div>

          {/* Real Tasks from DB */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-xl font-black text-slate-800">Project Tasks</h2>
              {canManageMembers && (
                <button
                  type="button"
                  onClick={() => setShowTaskModal(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-black uppercase tracking-wider text-white transition-colors hover:bg-blue-700"
                >
                  <PlusCircle size={14} />
                  Create Task
                </button>
              )}
            </div>
            <div className="space-y-3">
              {tasks.length > 0 ? (
                tasks.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100"
                  >
                    <div className="flex items-center gap-3">
                      {task.status === "done" ? (
                        <CheckCircle2 className="text-emerald-500" size={20} />
                      ) : (
                        <Clock className="text-amber-500" size={20} />
                      )}
                      <span
                        className={`font-bold ${task.status === "done" ? "text-slate-400 line-through" : "text-slate-700"}`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <span className="text-[10px] font-black uppercase px-2 py-1 bg-white rounded border border-slate-200 shadow-sm">
                      {task.priority || "Normal"}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 italic text-sm">
                  No tasks created for this project yet.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Team Members */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 h-fit">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
              <Users size={20} className="text-blue-900" /> Project Team
            </h2>
            {canManageMembers && (
              <button
                type="button"
                onClick={() => setShowMembersModal(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-white hover:bg-blue-700 transition-colors"
              >
                <UserPlus size={14} />
                Manage
              </button>
            )}
          </div>
          <div className="space-y-4">
            {project.members && project.members.length > 0 ? (
              project.members.map((member, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-900 text-white flex items-center justify-center text-xs font-bold">
                    {member.name?.charAt(0) || "U"}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-700">
                      {member.name}
                    </p>
                    <p className="text-[10px] text-slate-400 uppercase font-black">
                      {member.role || "Member"}
                    </p>
                  </div>
                  {canManageMembers && (
                    <button
                      type="button"
                      disabled={membersSubmitting}
                      onClick={() => removeMemberFromProject(member._id)}
                      className="ml-auto rounded-lg p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      title="Remove from project"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500 italic">
                No specific team members assigned yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {showMembersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h3 className="text-xl font-black text-slate-900">Manage Team Members</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Add or remove people from this project
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMembersModal(false)}
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                  Add member
                </label>
                <div className="flex gap-2">
                  <select
                    value={memberToAdd}
                    onChange={(e) => setMemberToAdd(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Select user...</option>
                    {assignableUsers.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addMemberToProject}
                    disabled={!memberToAdd || membersSubmitting}
                    className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-black text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowMembersModal(false)}
                className="rounded-xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {showTaskModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h3 className="text-xl font-black text-slate-900">Create Task</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Add a task for {project.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTaskModal(false)}
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                  Title
                </label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(event) =>
                    setNewTask((prev) => ({ ...prev, title: event.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  placeholder="Enter task title"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                  Description
                </label>
                <textarea
                  value={newTask.description}
                  onChange={(event) =>
                    setNewTask((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                  className="min-h-[100px] w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  placeholder="Describe this task"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                    Assign To
                  </label>
                  <select
                    value={newTask.assignedTo}
                    onChange={(event) =>
                      setNewTask((prev) => ({
                        ...prev,
                        assignedTo: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Select user</option>
                    {assignableUsers.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                    Priority
                  </label>
                  <select
                    value={newTask.priority}
                    onChange={(event) =>
                      setNewTask((prev) => ({ ...prev, priority: event.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newTask.dueDate}
                    onChange={(event) =>
                      setNewTask((prev) => ({ ...prev, dueDate: event.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowTaskModal(false)}
                className="rounded-xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateTask}
                disabled={taskSubmitting}
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-black text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                {taskSubmitting ? "Creating..." : "Create Task"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <div>
                <h3 className="text-xl font-black text-slate-900">Edit Project</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Update project details and status
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                  Title
                </label>
                <input
                  type="text"
                  value={editProject.title}
                  onChange={(event) =>
                    setEditProject((prev) => ({ ...prev, title: event.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                  Description
                </label>
                <textarea
                  value={editProject.description}
                  onChange={(event) =>
                    setEditProject((prev) => ({
                      ...prev,
                      description: event.target.value,
                    }))
                  }
                  className="min-h-[100px] w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                    Project manager
                  </label>
                  <select
                    value={editProject.managerId}
                    onChange={(event) =>
                      setEditProject((prev) => ({
                        ...prev,
                        managerId: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">Select a manager...</option>
                    {managers.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name} — {m.role}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                    Deadline
                  </label>
                  <input
                    type="date"
                    value={editProject.deadline}
                    onChange={(event) =>
                      setEditProject((prev) => ({
                        ...prev,
                        deadline: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-xs font-black uppercase tracking-wider text-slate-600">
                    Status
                  </label>
                  <select
                    value={editProject.status}
                    onChange={(event) =>
                      setEditProject((prev) => ({ ...prev, status: event.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="Active">Active</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="rounded-xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateProject}
                disabled={editSubmitting}
                className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-black text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                {editSubmitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetails;
