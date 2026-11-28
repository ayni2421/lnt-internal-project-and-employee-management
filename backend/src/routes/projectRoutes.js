const express = require("express");
const router = express.Router();
const {
  createProject,
  updateProject,
  deleteProject,
  removeMember,

  getAllProjects,
  getProjectById,
  getAssignedProject,
  addMember,
} = require("../controllers/projectController");
const { protect } = require("../middleware/authMiddleware");
const { managerOrAdmin } = require("../middleware/roleMiddleware");

// All routes require authentication
router.use(protect);

router.post("/", managerOrAdmin, createProject); // Create project
router.put("/:id", managerOrAdmin, updateProject); // Update project
router.delete("/:id", managerOrAdmin, deleteProject); // Delete project
router.delete("/:id/members/:userId", managerOrAdmin, removeMember); // Remove member

router.get("/", managerOrAdmin, getAllProjects); // Get all projects
router.get("/assigned", protect, getAssignedProject); // Get current user's assigned project
router.get("/:id", protect, getProjectById); // Get single project (access checked in controller)
router.post("/:id/members", managerOrAdmin, addMember); // Add member to project

module.exports = router;
