const express = require("express");
const router = express.Router();
const {
  createTask,
  updateTask,
  deleteTask,
  updateTaskStatus,
  assignTask,
} = require("../controllers/taskController");
const { protect } = require("../middleware/authMiddleware");
const User = require("../models/User");
const Project = require("../models/Project");
const { managerOrAdmin } = require("../middleware/roleMiddleware");
const Task = require("../models/task"); // ← Import Task model for GET routes

// All routes require authentication
router.use(protect);

// ========== YOUR ROUTES (CRUD Operations) ==========
router.post("/", managerOrAdmin, createTask); // Create task
router.put("/:id", updateTask); // Manager/Admin full edit, assignee limited edit
router.delete("/:id", managerOrAdmin, deleteTask); // Delete task
router.put("/:id/status", updateTaskStatus); // Assignee, Manager, or Admin can update status
router.put("/:id/assign", managerOrAdmin, assignTask); // Assign user

// ========== MEMBER A's ROUTES (GET Operations) ==========
// GET all tasks (no conflict - different HTTP method)
router.get("/", async (req, res) => {
  try {
    const user = req.user;
    let tasks;
    
    // Filter tasks based on user role
    if (user.role === "Admin" || user.role === "Manager") {
      // Admin and Manager can see all tasks
      tasks = await Task.find()
        .populate("assignedTo", "name email")
        .populate({
          path: "project",
          select: "title managerId",
          populate: {
            path: "managerId",
            select: "name email"
          }
        });
    } else {
      // Employee and Intern can only see tasks assigned to them
      tasks = await Task.find({ assignedTo: user._id })
        .populate("assignedTo", "name email")
        .populate({
          path: "project",
          select: "title managerId",
          populate: {
            path: "managerId",
            select: "name email"
          }
        });
    }
    
    res.json({ success: true, tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET tasks by project
router.get("/project/:projectId", async (req, res) => {
  try {
    const user = req.user;
    let tasks;
    
    // Filter tasks based on user role
    if (user.role === "Admin" || user.role === "Manager") {
      // Admin and Manager can see all project tasks
      tasks = await Task.find({ project: req.params.projectId })
        .populate("assignedTo", "name email")
        .populate({
          path: "project",
          select: "title managerId",
          populate: {
            path: "managerId",
            select: "name email"
          }
        });
    } else {
      // Employee and Intern can only see project tasks assigned to them
      tasks = await Task.find({ 
        project: req.params.projectId,
        assignedTo: user._id 
      })
        .populate("assignedTo", "name email")
        .populate({
          path: "project",
          select: "title managerId",
          populate: {
            path: "managerId",
            select: "name email"
          }
        });
    }
    
    res.json({ success: true, count: tasks.length, tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET single task by ID (no conflict - different HTTP method)
router.get("/:id", async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .populate("project", "title");
    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }
    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
