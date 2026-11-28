const User = require("../models/User");
const bcrypt = require("bcryptjs");
const { createAuditLog } = require("../utils/auditHelper");

const ROLES = ["Admin", "Manager", "Employee", "Intern"];
const PRIVILEGED_ROLES = ["Admin", "Manager"];

// Managers must never be able to touch Admin/Manager accounts (password reset,
// deactivation or edits) - otherwise they could take over the admin account.
const managerTargetsPrivilegedAccount = (requester, target) =>
  requester?.role === "Manager" && PRIVILEGED_ROLES.includes(target.role);

// GET /api/users - Get all users (with optional role filter)
const getUsers = async (req, res) => {
  try {
    const { role } = req.query;
    let query = {};

    if (role) {
      query.role = role;
    }

    const users = await User.find(query).select("-password");
    res.json({ success: true, count: users.length, users });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/users - Create new user
const createUser = async (req, res) => {
  try {
    const { name, email, role, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password required" });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: "Email already exists" });
    }

    // Managers may only create Employee/Intern accounts (no privilege escalation)
    const nextRole = role || "Intern";
    if (
      req.user?.role === "Manager" &&
      ["Admin", "Manager"].includes(nextRole)
    ) {
      return res
        .status(403)
        .json({ message: "Managers can only create Employee or Intern accounts" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: nextRole,
      isActive: true,
      mustChangePassword: true,
    });

    await createAuditLog({
      performedBy: req.user.id,
      action: "USER_CREATED",
      targetId: user._id,
      targetType: "User",
      details: { name: user.name, email: user.email, role: user.role },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: "User created successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// PUT /api/users/:id - Update user
const updateUser = async (req, res) => {
  try {
    const { name, email, role, isActive } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (managerTargetsPrivilegedAccount(req.user, user)) {
      return res.status(403).json({
        message: "Managers cannot modify Admin or Manager accounts",
      });
    }

    if (role && !ROLES.includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    if (email && email.toLowerCase() !== user.email) {
      const duplicate = await User.findOne({
        email: email.toLowerCase(),
        _id: { $ne: user._id },
      });
      if (duplicate) {
        return res.status(400).json({ message: "Email already exists" });
      }
    }

    if (name) user.name = name;
    if (email) user.email = email.toLowerCase();
    // Only Admins may change roles (and only to a valid role)
    const oldRole = user.role;
    if (role && req.user.role === "Admin") user.role = role;
    if (typeof isActive === "boolean") user.isActive = isActive;

    await user.save();

    // Audit: role change
    if (role && req.user.role === "Admin" && role !== oldRole) {
      await createAuditLog({
        performedBy: req.user.id,
        action: "ROLE_CHANGED",
        targetId: user._id,
        targetType: "User",
        details: { name: user.name, email: user.email, oldRole, newRole: user.role },
        ipAddress: req.ip,
      });
    }
    // Audit: activation / deactivation
    if (typeof isActive === "boolean") {
      await createAuditLog({
        performedBy: req.user.id,
        action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
        targetId: user._id,
        targetType: "User",
        details: { name: user.name, email: user.email, isActive },
        ipAddress: req.ip,
      });
    }

    res.json({
      success: true,
      message: "User updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/users/:id - Deactivate user
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    user.isActive = false;
    await user.save();
    await createAuditLog({
      performedBy: req.user.id,
      action: "USER_DEACTIVATED",
      targetId: user._id,
      targetType: "User",
      details: { name: user.name, email: user.email },
      ipAddress: req.ip,
    });
    res.json({ success: true, message: "User deactivated successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/users/:id/reset-password - Reset password
const resetPassword = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (managerTargetsPrivilegedAccount(req.user, user)) {
      return res.status(403).json({
        message: "Managers cannot reset Admin or Manager passwords",
      });
    }

    const tempPassword = "temp" + Math.random().toString(36).slice(-6);
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(tempPassword, salt);
    user.mustChangePassword = true;
    await user.save();
    // Log temp password server-side only — never expose it in the API response
    console.log(`[Password Reset] Temp password for ${user.email}: ${tempPassword}`);

    await createAuditLog({
      performedBy: req.user.id,
      action: "PASSWORD_RESET",
      targetId: user._id,
      targetType: "User",
      details: { name: user.name, email: user.email, resetBy: req.user.email },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: "Password reset successfully. The temporary password has been logged server-side.",
    });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  resetPassword,
};
