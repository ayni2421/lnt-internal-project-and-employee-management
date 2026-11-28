const express = require("express");
const router  = express.Router();
const { getAllAuditLogs } = require("../controllers/auditLogController");
const { protect }   = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/roleMiddleware");

// Admin only
router.get("/", protect, adminOnly, getAllAuditLogs);

module.exports = router;
