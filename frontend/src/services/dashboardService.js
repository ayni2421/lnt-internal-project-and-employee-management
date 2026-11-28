const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const getAuthHeaders = () => {
  const token = localStorage.getItem("authToken");
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

const fetchEndpoint = async (path) => {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Request failed");
    }
    return data;
  } catch (error) {
    console.error(`Dashboard error (${path}):`, error);
    return { success: false, message: error.message };
  }
};

// Personal dashboard — works for all roles
export const getPersonalDashboard = () => fetchEndpoint("/api/dashboard/my-dashboard");

// System-wide stats — admin/manager
export const getSystemStatistics = () => fetchEndpoint("/api/dashboard/stats");

// Tasks for a specific user — admin/manager only; pass userId as argument
export const getUserTasks = (userId) => fetchEndpoint(`/api/dashboard/users/${userId}/tasks`);

// Completed tasks for a specific user — admin/manager only
export const getUserCompletedTasks = (userId) => fetchEndpoint(`/api/dashboard/users/${userId}/completed-tasks`);

// Tasks-per-user report — admin/manager only
export const getTasksPerUserReport = () => fetchEndpoint("/api/dashboard/tasks-per-user");
