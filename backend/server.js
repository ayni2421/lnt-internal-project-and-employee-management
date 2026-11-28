const path = require("path");
const dotenv = require("dotenv");

const app = require("./src/app");
const connectDB = require("./src/config/database");

// Load environment variables
dotenv.config({
  path: path.resolve(__dirname, ".env"),
});

// Connect to database then start server
connectDB()
  .then(() => {
    console.log("✅ Database connected successfully");

    const parsedPort = Number.parseInt(process.env.PORT, 10);
    const PORT =
      Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 5000;

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Database connection failed:", err);
    process.exit(1);
  });