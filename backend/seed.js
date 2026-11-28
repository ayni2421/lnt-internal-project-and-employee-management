const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.resolve(__dirname, ".env") });

const User    = require("./src/models/User");
const Project = require("./src/models/Project");
const Task    = require("./src/models/task");
const Notification = require("./src/models/notification");
const Log     = require("./src/models/Log");

async function hash(pw) {
  return bcrypt.hash(pw, 10);
}

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅ Connected to database");

  // ── Wipe existing data ──────────────────────────────────────────
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Notification.deleteMany({}),
    Log.deleteMany({}),
  ]);
  console.log("🗑️  Cleared existing data");

  // ── Users ───────────────────────────────────────────────────────
  const users = await User.insertMany([
    { name: "System Administrator", email: "admin@lnt.com",    password: await hash("admin123"),    role: "Admin",    isActive: true, mustChangePassword: false },
    { name: "John Manager",         email: "john@lnt.com",     password: await hash("manager123"),  role: "Manager",  isActive: true, mustChangePassword: false },
    { name: "Sarah Manager",        email: "sarah@lnt.com",    password: await hash("manager123"),  role: "Manager",  isActive: true, mustChangePassword: false },
    { name: "Alice Employee",       email: "alice@lnt.com",    password: await hash("employee123"), role: "Employee", isActive: true, mustChangePassword: false },
    { name: "Bob Employee",         email: "bob@lnt.com",      password: await hash("employee123"), role: "Employee", isActive: true, mustChangePassword: false },
    { name: "Clara Intern",         email: "clara@lnt.com",    password: await hash("intern123"),   role: "Intern",   isActive: true, mustChangePassword: false },
    { name: "David Intern",         email: "david@lnt.com",    password: await hash("intern123"),   role: "Intern",   isActive: true, mustChangePassword: false },
  ]);

  const [admin, john, sarah, alice, bob, clara, david] = users;
  console.log(`👥 Created ${users.length} users`);

  // ── Projects ────────────────────────────────────────────────────
  const projects = await Project.insertMany([
    {
      title: "LNT Employee Portal Redesign",
      description: "Redesign the internal employee portal with a modern UI, better UX, and mobile-first approach. Includes new dashboard, profile management, and notification system.",
      deadline: new Date("2027-03-31"),
      createdBy: john._id,
      managerId: john._id,
      members: [alice._id, bob._id, clara._id],
      status: "Active",
      isActive: true,
    },
    {
      title: "Payroll Automation System",
      description: "Build an automated payroll calculation and processing system integrated with the HR database. Covers monthly payslip generation, tax deductions, and reporting.",
      deadline: new Date("2027-06-30"),
      createdBy: admin._id,
      managerId: sarah._id,
      members: [alice._id, david._id],
      status: "Active",
      isActive: true,
    },
    {
      title: "Internal Training Platform",
      description: "Develop an e-learning platform for onboarding new employees, compliance training, and skill development. Includes video modules, quizzes, and progress tracking.",
      deadline: new Date("2026-12-31"),
      createdBy: admin._id,
      managerId: john._id,
      members: [bob._id, clara._id, david._id],
      status: "Completed",
      isActive: true,
    },
  ]);

  const [portalProject, payrollProject, trainingProject] = projects;
  console.log(`📁 Created ${projects.length} projects`);

  // ── Tasks ───────────────────────────────────────────────────────
  const tasks = await Task.insertMany([
    // Portal project tasks
    {
      title: "Design new dashboard wireframes",
      description: "Create high-fidelity wireframes for the new admin and employee dashboards using Figma.",
      project: portalProject._id,
      assignedTo: alice._id,
      createdBy: john._id,
      status: "done",
      priority: "high",
      dueDate: new Date("2027-01-15"),
    },
    {
      title: "Implement role-based navigation",
      description: "Build dynamic sidebar navigation that adapts based on user role (Admin, Manager, Employee, Intern).",
      project: portalProject._id,
      assignedTo: bob._id,
      createdBy: john._id,
      status: "done",
      priority: "high",
      dueDate: new Date("2027-01-20"),
    },
    {
      title: "Build notification system UI",
      description: "Implement real-time notification bell with unread count badge and dropdown panel.",
      project: portalProject._id,
      assignedTo: alice._id,
      createdBy: john._id,
      status: "in_progress",
      priority: "medium",
      dueDate: new Date("2027-02-10"),
    },
    {
      title: "Mobile responsiveness testing",
      description: "Test and fix all pages on mobile devices. Ensure sidebar collapses correctly and all modals are usable on small screens.",
      project: portalProject._id,
      assignedTo: clara._id,
      createdBy: john._id,
      status: "todo",
      priority: "medium",
      dueDate: new Date("2027-02-28"),
    },
    {
      title: "User profile page enhancements",
      description: "Add task completion statistics, activity level indicator, and recently completed tasks section to the profile page.",
      project: portalProject._id,
      assignedTo: bob._id,
      createdBy: john._id,
      status: "in_progress",
      priority: "low",
      dueDate: new Date("2027-03-15"),
    },

    // Payroll project tasks
    {
      title: "Design payroll database schema",
      description: "Create MongoDB schema for employees, payroll periods, deductions, and payslips.",
      project: payrollProject._id,
      assignedTo: alice._id,
      createdBy: sarah._id,
      status: "done",
      priority: "high",
      dueDate: new Date("2027-02-01"),
    },
    {
      title: "Build salary calculation engine",
      description: "Implement core salary calculation logic including basic pay, allowances, tax deductions, and net pay computation.",
      project: payrollProject._id,
      assignedTo: david._id,
      createdBy: sarah._id,
      status: "in_progress",
      priority: "urgent",
      dueDate: new Date("2027-03-15"),
    },
    {
      title: "Generate monthly payslip PDFs",
      description: "Build a PDF generation service for payslips using the calculated payroll data.",
      project: payrollProject._id,
      assignedTo: alice._id,
      createdBy: sarah._id,
      status: "todo",
      priority: "high",
      dueDate: new Date("2027-04-30"),
    },

    // Training project tasks (completed project)
    {
      title: "Create onboarding video modules",
      description: "Record and upload 10 onboarding video modules covering company policy, tools, and processes.",
      project: trainingProject._id,
      assignedTo: bob._id,
      createdBy: john._id,
      status: "done",
      priority: "high",
      dueDate: new Date("2026-10-30"),
    },
    {
      title: "Build quiz and assessment module",
      description: "Implement multiple-choice quizzes with auto-grading and pass/fail tracking.",
      project: trainingProject._id,
      assignedTo: clara._id,
      createdBy: john._id,
      status: "done",
      priority: "medium",
      dueDate: new Date("2026-11-15"),
    },
    {
      title: "Employee progress tracking dashboard",
      description: "Build a manager-facing dashboard showing each employee's training progress and completion status.",
      project: trainingProject._id,
      assignedTo: david._id,
      createdBy: john._id,
      status: "done",
      priority: "medium",
      dueDate: new Date("2026-12-01"),
    },
  ]);
  console.log(`✅ Created ${tasks.length} tasks`);

  // ── Notifications ───────────────────────────────────────────────
  await Notification.insertMany([
    { user: alice._id, message: "New task assigned: Build notification system UI", type: "TASK_ASSIGNED", isRead: false },
    { user: bob._id,   message: "New task assigned: User profile page enhancements", type: "TASK_ASSIGNED", isRead: false },
    { user: david._id, message: "New task assigned: Build salary calculation engine", type: "TASK_ASSIGNED", isRead: true },
    { user: clara._id, message: "Task updated: Mobile responsiveness testing", type: "TASK_UPDATED", isRead: false },
    { user: alice._id, message: "Task updated: Generate monthly payslip PDFs", type: "TASK_UPDATED", isRead: true },
  ]);
  console.log("🔔 Created notifications");

  // ── Daily logs ──────────────────────────────────────────────────
  await Log.insertMany([
    { project: portalProject._id, user: clara._id, text: "Completed initial setup of the development environment and reviewed project requirements." },
    { project: portalProject._id, user: alice._id, text: "Finished dashboard wireframes and shared with the team for review. Received positive feedback." },
    { project: payrollProject._id, user: david._id, text: "Working on the salary calculation engine. Basic pay and allowance logic is done. Starting tax deduction module tomorrow." },
    { project: trainingProject._id, user: bob._id, text: "All 10 onboarding video modules have been recorded, edited, and uploaded to the platform." },
  ]);
  console.log("📝 Created daily logs");

  console.log("\n✅ Seed complete!");
  console.log("─────────────────────────────────────");
  console.log("👤 Admin:    admin@lnt.com   / admin123");
  console.log("👤 Manager:  john@lnt.com    / manager123");
  console.log("👤 Manager:  sarah@lnt.com   / manager123");
  console.log("👤 Employee: alice@lnt.com   / employee123");
  console.log("👤 Employee: bob@lnt.com     / employee123");
  console.log("👤 Intern:   clara@lnt.com   / intern123");
  console.log("👤 Intern:   david@lnt.com   / intern123");
  console.log("─────────────────────────────────────");

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
