const mongoose = require("mongoose");
const Project = require("../models/Project");
const Task = require("../models/task");
const Comment = require("../models/comment");
const User = require("../models/User");
const { createAuditLog } = require("../utils/auditHelper");

// POST /api/projects - Create a new project
const createProject = async (req, res) => {
  try {
    const { title, description, deadline, managerId } = req.body;

    if (!title || !description || !deadline) {
      return res.status(400).json({
        success: false,
        message: "Title, description, and deadline are required",
      });
    }

    // Parse deadline date
    const deadlineDate = new Date(deadline);
    if (isNaN(deadlineDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid deadline date format",
      });
    }

    // When no manager is picked, the creator (Admin or Manager) owns the project.
    const resolvedManagerId = managerId || req.user.id;

    // Verify manager exists and has Manager (or Admin) role
    const manager = await User.findById(resolvedManagerId);
    if (!manager || !["Manager", "Admin"].includes(manager.role)) {
      return res.status(400).json({ success: false, message: "Invalid manager selected" });
    }

    // A Manager may only assign another Manager as project manager — not an Admin
    if (req.user.role === "Manager" && manager.role === "Admin") {
      return res.status(403).json({ success: false, message: "Managers cannot assign an Admin as project manager" });
    }

    const project = await Project.create({
      title,
      description,
      deadline: deadlineDate,
      managerId: resolvedManagerId,
      createdBy: req.user.id,
      members: [],
    });

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      project,
    });
  } catch (error) {
    console.error("Create project error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// PUT /api/projects/:id - Update a project
const updateProject = async (req, res) => {
  try {
    const { title, description, deadline, status, managerId } = req.body;
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    if (title) project.title = title;
    if (description) project.description = description;
    if (deadline) project.deadline = deadline;
    if (status) project.status = status;
    if (managerId) {
      const manager = await User.findById(managerId);
      if (!manager || !["Manager", "Admin"].includes(manager.role)) {
        return res.status(400).json({ success: false, message: "Invalid manager selected" });
      }
      // A Manager may not reassign the project to an Admin
      if (req.user.role === "Manager" && manager.role === "Admin") {
        return res.status(403).json({ success: false, message: "Managers cannot assign an Admin as project manager" });
      }
      project.managerId = managerId;
    }

    await project.save();

    res.json({
      success: true,
      message: "Project updated successfully",
      project,
    });
  } catch (error) {
    console.error("Update project error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// DELETE /api/projects/:id - Delete a project
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    // Remove dependent data so no orphan tasks/comments are left behind
    const taskIds = await Task.distinct("_id", { project: project._id });
    await Comment.deleteMany({ task: { $in: taskIds } });
    await Task.deleteMany({ project: project._id });
    await project.deleteOne();

    await createAuditLog({
      performedBy: req.user.id,
      action: "PROJECT_DELETED",
      targetId: project._id,
      targetType: "Project",
      details: { title: project.title },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: "Project deleted successfully",
    });
  } catch (error) {
    console.error("Delete project error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// DELETE /api/projects/:id/members/:userId - Remove member from project
const removeMember = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);

    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    project.members = project.members.filter(
      (member) => member.toString() !== req.params.userId,
    );

    await project.save();

    res.json({
      success: true,
      message: "Member removed from project successfully",
    });
  } catch (error) {
    console.error("Remove member error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/projects - Get all projects
const getAllProjects = async (req, res) => {
  try {
    const projects = await Project.find()
      .populate("createdBy", "name email role")
      .populate("members", "name email role")
      .populate("managerId", "name email role")
      .lean();

    const projectIds = projects.map((project) => project._id);
    const tasksByProject = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $group: {
          _id: "$project",
          totalTasks: { $sum: 1 },
          completedTasks: {
            $sum: {
              $cond: [{ $eq: ["$status", "done"] }, 1, 0],
            },
          },
        },
      },
    ]);

    const taskSummary = tasksByProject.reduce((acc, item) => {
      acc[item._id.toString()] = item;
      return acc;
    }, {});

    const projectsWithProgress = projects.map((project) => {
      const stats = taskSummary[project._id.toString()] || {
        totalTasks: 0,
        completedTasks: 0,
      };
      const progress = stats.totalTasks
        ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
        : project.status === "Completed"
          ? 100
          : 0;

      return {
        ...project,
        progress,
      };
    });

    res.json({
      success: true,
      count: projectsWithProgress.length,
      projects: projectsWithProgress,
    });
  } catch (error) {
    console.error("Get all projects error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/projects/:id - Get single project by ID
const getProjectById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    const project = await Project.findById(req.params.id)
      .populate("createdBy", "name email role")
      .populate("members", "name email role")
      .populate("managerId", "name email role");

    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    // Access control: admins/managers, the project manager, and project members
    const requesterId = (req.user.id || req.user._id).toString();
    const isManagerOrAdmin = ["Admin", "Manager"].includes(req.user.role);
    const isProjectManager =
      (project.managerId?._id || project.managerId || "").toString() ===
      requesterId;
    const isMember = (project.members || []).some(
      (member) => (member._id || member).toString() === requesterId,
    );

    if (!isManagerOrAdmin && !isProjectManager && !isMember) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You are not part of this project.",
      });
    }

    res.json({
      success: true,
      project,
    });
  } catch (error) {
    console.error("Get project by ID error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/projects/assigned - Get project assigned to current user
const getAssignedProject = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    const user = await User.findById(userId);

    let projects;

    if (user.role === "Employee" || user.role === "Intern") {
      // Employees and Interns see projects they are members of
      projects = await Project.find({ members: userId })
        .populate("createdBy", "name email")
        .populate("members", "name email")
        .populate("managerId", "name email");
    } else {
      // Managers see projects they created OR projects assigned to them by admin
      projects = await Project.find({
        $or: [
          { createdBy: userId }, // Projects they created
          { managerId: userId }  // Projects assigned to them by admin
        ]
      })
        .populate("createdBy", "name email")
        .populate("members", "name email")
        .populate("managerId", "name email");
    }

    if (!projects || projects.length === 0) {
      return res.json({
        success: true,
        projects: [],
        message: "No assigned projects found",
      });
    }

    res.json({
      success: true,
      projects,
    });
  } catch (error) {
    console.error("Get assigned project error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/projects/:id/members - Add member to project
const addMember = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "userId is required" });
    }

    const project = await Project.findById(req.params.id);

    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    const member = await User.findById(userId).select("name email role isActive");
    if (!member) {
      return res
        .status(400)
        .json({ success: false, message: "User not found" });
    }

    // members are ObjectIds, so compare as strings (includes() never matches)
    const alreadyMember = project.members.some(
      (existing) => existing.toString() === member._id.toString(),
    );
    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: "User is already a member of this project",
      });
    }

    project.members.push(member._id);
    await project.save();

    res.json({
      success: true,
      message: "Member added to project successfully",
      project,
    });
  } catch (error) {
    console.error("Add member error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// EXPORT ALL FUNCTIONS

module.exports = {
  createProject,
  updateProject,
  deleteProject,
  removeMember,

  getAllProjects,
  getProjectById,
  getAssignedProject,
  addMember,
};
