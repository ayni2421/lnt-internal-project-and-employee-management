const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const User = require("./src/models/User");

dotenv.config();

async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to database");

    const existing = await User.findOne({ email: "admin@lnt.com" });
    if (existing) {
      console.log("Admin already exists:", existing.email);
    } else {
      const hashedPassword = await bcrypt.hash("admin123", 10);
      await User.create({
        name: "System Administrator",
        email: "admin@lnt.com",
        password: hashedPassword,
        role: "Admin",
        isActive: true,
        mustChangePassword: true,
      });
      console.log("\n✅ ADMIN CREATED!");
      console.log("📧 Email: admin@lnt.com");
      console.log("🔑 Password: admin123");
    }

    // Create sample managers
    const managers = [
      { name: "John Manager", email: "john@lnt.com", password: "manager123" },
      { name: "Sarah Manager", email: "sarah@lnt.com", password: "manager123" },
    ];

    for (const mgr of managers) {
      const existingMgr = await User.findOne({ email: mgr.email });
      if (!existingMgr) {
        const hashedPassword = await bcrypt.hash(mgr.password, 10);
        await User.create({
          name: mgr.name,
          email: mgr.email,
          password: hashedPassword,
          role: "Manager",
          isActive: true,
          mustChangePassword: false,
        });
        console.log(`✅ MANAGER CREATED: ${mgr.email}`);
      } else {
        console.log(`Manager already exists: ${mgr.email}`);
      }
    }

    process.exit(0);
  } catch (error) {
    console.error("Error:", error.message);
    process.exit(1);
  }
}

createAdmin();
