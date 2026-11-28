const AuditLog = require("../models/AuditLog");

/**
 * Write an audit entry.
 * Never throws — if the write fails, the error is logged and
 * the calling operation continues normally.
 */
const createAuditLog = async ({ performedBy, action, targetId, targetType, details, ipAddress }) => {
  try {
    await AuditLog.create({ performedBy, action, targetId, targetType, details: details || {}, ipAddress: ipAddress || "" });
  } catch (err) {
    console.error("[AuditLog] Failed to write audit entry:", err.message);
  }
};

module.exports = { createAuditLog };
