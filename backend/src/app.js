const express = require("express");
const cors = require("cors");

// ROUTES
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const projectRoutes = require("./routes/projectRoutes");
const taskRoutes = require("./routes/taskRoutes");
const commentRoutes = require("./routes/commentRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const logRoutes = require("./routes/logRoutes");
const userStatusRoutes = require("./routes/userStatusRoutes");
const auditLogRoutes  = require("./routes/auditLogRoutes");

const app = express();

// ========================
// ✅ CORS CONFIG (SAFE + FLEXIBLE)
// ========================
const allowedOrigins = ["http://localhost:5173", "http://localhost:3000"];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) {
        callback(null, true);
        return;
      }

      const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
        origin,
      );
      if (allowedOrigins.includes(origin) || isLocalhost) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);

// ========================
// ✅ MIDDLEWARE
// ========================
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ========================
// ✅ ROUTES
// ========================
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/logs", logRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userStatusRoutes);
app.use("/api/audit-logs", auditLogRoutes);

// ========================
// ✅ HEALTH CHECK ROUTE
// ========================
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Server is running",
  });
});

// ========================
// ✅ ROOT TEST ROUTE
// ========================
app.get("/", (req, res) => {
  res.send("API is working");
});

// ========================
// ❌ 404 HANDLER
// ========================
app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.originalUrl}`,
  });
});

// ========================
// ❌ GLOBAL ERROR HANDLER
// ========================
app.use((err, req, res, next) => {
  res.status(500).json({
    message: err.message || "Server Error",
  });
});

module.exports = app;
