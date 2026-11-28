const Log = require("../models/Log");
const Project = require("../models/Project");

const createLog = async (req, res) => {
  try {
    const { projectId, text } = req.body;

    if (!projectId || !text) {
      return res
        .status(400)
        .json({ success: false, message: "projectId and text are required" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res
        .status(404)
        .json({ success: false, message: "Project not found" });
    }

    const log = await Log.create({
      project: projectId,
      user: req.user.id,
      text,
    });

    res.status(201).json({ success: true, log });
  } catch (error) {
    console.error("Create log error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getProjectLogs = async (req, res) => {
  try {
    const logs = await Log.find({ project: req.params.projectId })
      .populate("user", "name email role")
      .sort({ createdAt: -1 });

    res.json({ success: true, logs });
  } catch (error) {
    console.error("Get project logs error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = { createLog, getProjectLogs };
