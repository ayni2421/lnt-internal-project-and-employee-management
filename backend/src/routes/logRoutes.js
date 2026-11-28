const express = require("express");
const router = express.Router();
const { createLog, getProjectLogs } = require("../controllers/logController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.post("/", createLog);
router.get("/project/:projectId", getProjectLogs);

module.exports = router;
