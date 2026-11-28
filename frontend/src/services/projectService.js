// Project Service - API calls for Projects
// Connects with Yabsra's Project pages

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000/api";

// Get token from localStorage
const getToken = () => localStorage.getItem("authToken");

// Get all projects
export const fetchProjects = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
    });

    const data = await response.json();

    if (data.success) {
      return { success: true, data: data.projects };
    } else {
      return { success: false, message: data.message };
    }
  } catch (error) {
    console.error("Error fetching projects:", error);
    return { success: false, message: "Failed to fetch projects" };
  }
};

// Get single project by ID
export const fetchProjectById = async (projectId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
    });

    const data = await response.json();

    if (data.success) {
      return { success: true, data: data.project };
    } else {
      return { success: false, message: data.message };
    }
  } catch (error) {
    console.error("Error fetching project:", error);
    return { success: false, message: "Failed to fetch project" };
  }
};

// Get project name by ID (helper for Task Board)
export const getProjectName = async (projectId) => {
  const result = await fetchProjectById(projectId);
  if (result.success) {
    return result.data.title || `Project ${projectId}`;
  }
  return `Project ${projectId}`;
};

// Create new project (Admin/Manager only)
export const createProject = async (projectData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify(projectData),
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error creating project:", error);
    return { success: false, message: "Failed to create project" };
  }
};

// Get projects (real API only - no mock data fallback)
export const getProjects = async () => {
  const result = await fetchProjects();

  if (result.success && result.data.length > 0) {
    return result.data;
  }

  // Return empty array if no projects - no mock data fallback
  console.log("No projects found in database");
  return [];
};
