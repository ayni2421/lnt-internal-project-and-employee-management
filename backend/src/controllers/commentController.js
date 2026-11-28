const mongoose = require("mongoose");
const Comment = require("../models/comment");
const Task = require("../models/task");
const Project = require("../models/Project");
const Notification = require("../models/notification");

const isSameId = (a, b) => Boolean(a) && Boolean(b) && a.toString() === b.toString();

// Admin/Manager see everything; otherwise only the assignee, the project
// manager and project members may read/write a task's comments.
const canAccessTask = (user, task, project) => {
  if (!user || !task) return false;
  if (["Admin", "Manager"].includes(user.role)) return true;

  const userId = user._id || user.id;

  if (isSameId(task.assignedTo, userId)) return true;
  if (!project) return false;

  if (isSameId(project.managerId, userId)) return true;

  return (project.members || []).some((member) =>
    isSameId(member._id || member, userId),
  );
};

// Loads the task + its project and enforces access. Returns an HTTP error
// response body/status when the requester may not touch the task.
const loadTaskForRequester = async (req) => {
  if (!mongoose.isValidObjectId(req.params.taskId)) {
    return { error: { status: 404, body: { message: "Task not found" } } };
  }

  const task = await Task.findById(req.params.taskId);
  if (!task) {
    return { error: { status: 404, body: { message: "Task not found" } } };
  }

  const project = await Project.findById(task.project);
  if (!canAccessTask(req.user, task, project)) {
    return {
      error: {
        status: 403,
        body: { message: "Access denied. You are not part of this task." },
      },
    };
  }

  return { task };
};

/**
 * ADD COMMENT
 */
const addComment = async (req, res) => {
  try {
    const text = (req.body.text || "").trim();

    if (!text) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const { task, error } = await loadTaskForRequester(req);
    if (error) {
      return res.status(error.status).json(error.body);
    }

    const comment = await Comment.create({
      task: task._id,
      user: req.user._id,
      text,
    });

    // ✅ CREATE NOTIFICATION
    if (task.assignedTo && !isSameId(task.assignedTo, req.user._id)) {
      await Notification.create({
        user: task.assignedTo,
        message: "New comment added to your task",
        type: "COMMENT_ADDED",
      });
    }

    const populated = await comment.populate("user", "name");
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * GET COMMENTS
 */
const getComments = async (req, res) => {
  try {
    const { task, error } = await loadTaskForRequester(req);
    if (error) {
      return res.status(error.status).json(error.body);
    }

    const comments = await Comment.find({ task: task._id }).populate(
      "user",
      "name",
    );

    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addComment,
  getComments,
};
