const Task = require("../models/task");
const Comment = require("../models/comment");
const Notification = require("../models/notification");
const { createAuditLog } = require("../utils/auditHelper");

// Who may change a task: managers/admins (every field), or the assignee (status only).
const getTaskPermissions = (user, task) => {
  const requesterId = (user?.id || user?._id || "").toString();
  const assigneeId = (task.assignedTo || "").toString();

  return {
    isManagerOrAdmin: ["Admin", "Manager"].includes(user?.role),
    isAssignee: Boolean(requesterId) && requesterId === assigneeId,
  };
};

const normalizeStatus = (value) => {
  const v = (value || "").toString().trim().toLowerCase();
  if (["todo", "to do", "pending"].includes(v)) return "todo";
  if (["in_progress", "in progress", "in-progress", "inprogress"].includes(v))
    return "in_progress";
  if (["done", "completed", "complete"].includes(v)) return "done";
  return undefined;
};

// Create a new task
const createTask = async (req, res) => {
  try {
    const { title, description, project, assignedTo, priority, dueDate } =
      req.body;

    if (!title || !description || !project || !assignedTo || !dueDate) {
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields: title, description, project, assignedTo, dueDate",
      });
    }

    const task = new Task({
      title,
      description,
      project,
      assignedTo,
      createdBy: req.user.id,
      priority: priority || "medium",
      dueDate,
      status: "todo",
    });

    await task.save();

    // Create DB notification
    await Notification.create({
      user: assignedTo,
      message: `New task assigned: ${task.title}`,
      type: "TASK_ASSIGNED",
    });

    // Emit real-time socket event to assignee's room
    const io = req.app.get("io");
    if (io) {
      io.to(assignedTo.toString()).emit("notification", {
        message: `New task assigned: ${task.title}`,
        type: "TASK_ASSIGNED",
        createdAt: new Date(),
      });
    }

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      task,
    });
  } catch (error) {
    console.error("Create task error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update task
const updateTask = async (req, res) => {
  try {
    const { title, description, status, priority, dueDate } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    const nextStatus = status ? normalizeStatus(status) : undefined;

    if (status && !nextStatus) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Use: todo, in_progress, done",
      });
    }

    const { isManagerOrAdmin, isAssignee } = getTaskPermissions(req.user, task);

    if (!isManagerOrAdmin && !isAssignee) {
      return res.status(403).json({
        success: false,
        message: "Only assigned user, manager, or admin can update this task",
      });
    }

    // Assignee can only update status. Manager/Admin can update all fields.
    if (!isManagerOrAdmin) {
      if (!nextStatus) {
        return res.status(400).json({
          success: false,
          message: "Assigned users can update status only",
        });
      }
      task.status = nextStatus;
    } else {
      if (title) task.title = title;
      if (description) task.description = description;
      if (nextStatus) task.status = nextStatus;
      if (priority) task.priority = priority;
      if (dueDate) task.dueDate = dueDate;
    }

    await task.save();

    if (task.assignedTo) {
      await Notification.create({
        user: task.assignedTo,
        message: `Task updated: ${task.title}`,
        type: "TASK_UPDATED",
      });
      const io = req.app.get("io");
      if (io) io.to(task.assignedTo.toString()).emit("notification", {
        message: `Task updated: ${task.title}`,
        type: "TASK_UPDATED",
        createdAt: new Date(),
      });
    }

    res.json({ success: true, message: "Task updated successfully", task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete task
const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    await Comment.deleteMany({ task: task._id });
    await task.deleteOne();

    await createAuditLog({
      performedBy: req.user.id,
      action: "TASK_DELETED",
      targetId: task._id,
      targetType: "Task",
      details: { title: task.title, project: task.project },
      ipAddress: req.ip,
    });

    res.json({ success: true, message: "Task deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/tasks/project/:projectId - Get tasks by project
const getTasksByProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    const tasks = await Task.find({ project: projectId })
      .populate("assignedTo", "name email")
      .populate("project", "title status");

    res.json({ success: true, count: tasks.length, tasks });
  } catch (error) {
    console.error("Get tasks by project error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Update task status only
const updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    const nextStatus = normalizeStatus(status);
    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Use: todo, in_progress, done",
      });
    }

    const { isManagerOrAdmin, isAssignee } = getTaskPermissions(req.user, task);

    if (!isManagerOrAdmin && !isAssignee) {
      return res.status(403).json({
        success: false,
        message: "Only assigned user, manager, or admin can update task status",
      });
    }

    task.status = nextStatus;
    await task.save();

    if (task.assignedTo) {
      await Notification.create({
        user: task.assignedTo,
        message: `Task status updated: ${task.title}`,
        type: "TASK_UPDATED",
      });
      const io = req.app.get("io");
      if (io) io.to(task.assignedTo.toString()).emit("notification", {
        message: `Task status updated: ${task.title}`,
        type: "TASK_UPDATED",
        createdAt: new Date(),
      });
    }

    res.json({ success: true, message: "Task status updated successfully", task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Assign user to task
const assignTask = async (req, res) => {
  try {
    const { userId } = req.body;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }

    task.assignedTo = userId;
    await task.save();

    // ✅ CREATE NOTIFICATION (RE-ASSIGN)
    await Notification.create({
      user: userId,
      message: `You have been assigned a task: ${task.title}`,
      type: "TASK_ASSIGNED",
    });

    res.json({
      success: true,
      message: "Task assigned successfully",
      task,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createTask,
  updateTask,
  deleteTask,
  updateTaskStatus,
  assignTask,
};
