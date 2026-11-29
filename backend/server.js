const path   = require("path");
const http   = require("http");
const dotenv = require("dotenv");
const { Server } = require("socket.io");
const jwt    = require("jsonwebtoken");

const app       = require("./src/app");
const connectDB = require("./src/config/database");

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, ".env") });

// Create HTTP server so Socket.IO can share it
const server = http.createServer(app);

// ── Socket.IO setup ─────────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: (origin, cb) => {
      if (!origin) return cb(null, true);
      const local = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
      cb(local ? null : new Error("Not allowed by CORS"), local);
    },
    credentials: true,
  },
});

// Authenticate socket connections with JWT
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error("Authentication error: no token"));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id;
    next();
  } catch {
    next(new Error("Authentication error: invalid token"));
  }
});

io.on("connection", (socket) => {
  // Each user joins their own private room
  socket.join(socket.userId);
  socket.on("disconnect", () => {});
});

// Make io accessible to controllers via app settings
app.set("io", io);

// ── Start server ─────────────────────────────────────────────────────────────
connectDB()
  .then(() => {
    console.log("✅ Database connected successfully");

    const parsedPort = Number.parseInt(process.env.PORT, 10);
    const PORT = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 5000;

    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT} (HTTP + WebSocket)`);
    });
  })
  .catch((err) => {
    console.error("❌ Database connection failed:", err);
    process.exit(1);
  });
