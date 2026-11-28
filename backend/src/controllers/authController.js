const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const normalizedEmail = email.toLowerCase();
    let normalizedRole = ["Admin", "Manager", "Employee", "Intern"].includes(role)
      ? role
      : "Intern";

    // Managers may only create Employee/Intern accounts (no privilege escalation)
    if (
      req.user?.role === "Manager" &&
      ["Admin", "Manager"].includes(normalizedRole)
    ) {
      return res.status(403).json({
        message: "Managers can only create Employee or Intern accounts",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role: normalizedRole,
      isActive: true,
      mustChangePassword: false,
    });

    return res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.log("REGISTER ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const jwtSecret = process.env.JWT_SECRET;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    if (!jwtSecret) {
      return res.status(500).json({
        message: "Server configuration error: JWT_SECRET is missing",
      });
    }

    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: "Account deactivated" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        role: user.role,
      },
      jwtSecret,
      { expiresIn: "7d" }
    );

    const response = {
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    };
    
    return res.json(response);
    
  } catch (error) {
    console.error("💥 LOGIN ERROR:", error);
    console.error("💥 Error stack:", error.stack);

    return res.status(500).json({
      message: error.message,
    });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        success: false, 
        message: "Current password and new password are required" 
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: "New password must be at least 6 characters long" 
      });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        message: "Current password is incorrect" 
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password and remove mustChangePassword flag
    await User.findByIdAndUpdate(userId, {
      password: hashedPassword,
      mustChangePassword: false,
    });

    // Generate new token
    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      message: "Password changed successfully",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: false,
      },
    });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error" 
    });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ 
        success: false, 
        message: "Email is required" 
      });
    }

    const normalizedEmail = email.toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    const genericMessage =
      "If that account exists, a temporary password has been sent. You must change it on your next login.";

    // Always answer the same way so the endpoint cannot be used to enumerate accounts
    if (!user) {
      return res.json({ success: true, message: genericMessage });
    }

    // Generate a temporary password
    const tempPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-4).toUpperCase();
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(tempPassword, salt);

    // Update user password and set mustChangePassword flag
    await User.findByIdAndUpdate(user._id, {
      password: hashedPassword,
      mustChangePassword: true,
    });

    // In a production environment, you would send an email here
    // For development purposes, log the temporary password
    console.log(`🔐 PASSWORD RESET for ${user.email}:`);
    console.log(`Temporary Password: ${tempPassword}`);
    console.log(`User must change password on next login.`);

    // Return success message without exposing the password
    res.json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error("Password reset error:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error" 
    });
  }
};

const getUsers = async (req, res) => {
    try {
        const users = await User.find({}, '-password');
        return res.json({ success: true, users });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

module.exports = { register, login, changePassword, resetPassword, getUsers };
