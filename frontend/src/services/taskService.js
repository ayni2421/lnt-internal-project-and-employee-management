// Task Service - connects to backend /api/tasks and /api/comments
const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const getToken = () => localStorage.getItem("authToken");

const headers = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

// GET all tasks
export const fetchTasks = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/tasks`, { headers: headers() });
    const data = await res.json();
    if (data.success) return { success: true, data: data.tasks };
    return { success: false, message: data.message };
  } catch (err) {
    return { success: false, message: "Failed to fetch tasks" };
  }
};

// GET single task by ID
export const fetchTaskById = async (id) => {
  try {
    const res = await fetch(`${API_BASE_URL}/tasks/${id}`, { headers: headers() });
    const data = await res.json();
    if (data.success) return { success: true, data: data.task };
    return { success: false, message: data.message };
  } catch (err) {
    return { success: false, message: "Failed to fetch task" };
  }
};

// POST create task (Manager/Admin only)
// body: { title, description, project, assignedTo, priority, dueDate }
export const createTask = async (taskData) => {
  try {
    const res = await fetch(`${API_BASE_URL}/tasks`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(taskData),
    });
    const data = await res.json();
    return data;
  } catch (err) {
    return { success: false, message: "Failed to create task" };
  }
};

// PUT update task (Manager/Admin only)
export const updateTask = async (id, taskData) => {
  try {
    const res = await fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify(taskData),
    });
    const data = await res.json();
    return data;
  } catch (err) {
    return { success: false, message: "Failed to update task" };
  }
};

// PUT update task status only
// body: { status: "todo" | "in_progress" | "done" }
export const updateTaskStatus = async (id, status) => {
  try {
    const res = await fetch(`${API_BASE_URL}/tasks/${id}/status`, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    return data;
  } catch (err) {
    return { success: false, message: "Failed to update status" };
  }
};

// DELETE task (Manager/Admin only)
export const deleteTask = async (id) => {
  try {
    const res = await fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: "DELETE",
      headers: headers(),
    });
    const data = await res.json();
    return data;
  } catch (err) {
    return { success: false, message: "Failed to delete task" };
  }
};

// GET comments for a task
export const fetchComments = async (taskId) => {
  try {
    const res = await fetch(`${API_BASE_URL}/comments/${taskId}`, { headers: headers() });
    const data = await res.json();
    // backend returns array directly
    if (Array.isArray(data)) return { success: true, data };
    return { success: false, message: "Failed to load comments" };
  } catch (err) {
    return { success: false, message: "Failed to fetch comments" };
  }
};

// POST add comment to a task
// body: { text: "..." }
export const addComment = async (taskId, text) => {
  try {
    const res = await fetch(`${API_BASE_URL}/comments/${taskId}`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    return data;
  } catch (err) {
    return { success: false, message: "Failed to add comment" };
  }
};
