/**
 * One-time migration: normalise legacy task status and priority values.
 *
 * Old capitalised values → canonical lowercase values:
 *   status:   "Pending"    → "todo"
 *             "In Progress"→ "in_progress"
 *             "Completed"  → "done"
 *   priority: "Low"        → "low"
 *             "Medium"     → "medium"
 *             "High"       → "high"
 *
 * Run once with:  node migrate-tasks.js
 */

const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config({ path: path.resolve(__dirname, ".env") });

// Use the raw model so we bypass the (now-strict) enum validator
const taskSchema = new mongoose.Schema({}, { strict: false });
const Task = mongoose.model("Task", taskSchema, "tasks");

const STATUS_MAP = {
  Pending:     "todo",
  "In Progress": "in_progress",
  Completed:   "done",
  completed:   "done",
  pending:     "todo",
};

const PRIORITY_MAP = {
  Low:    "low",
  Medium: "medium",
  High:   "high",
};

async function migrate() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅ Connected to database");

  let statusFixed = 0;
  let priorityFixed = 0;

  for (const [old, canonical] of Object.entries(STATUS_MAP)) {
    const result = await Task.updateMany(
      { status: old },
      { $set: { status: canonical } }
    );
    if (result.modifiedCount > 0) {
      console.log(`  status "${old}" → "${canonical}": ${result.modifiedCount} task(s)`);
      statusFixed += result.modifiedCount;
    }
  }

  for (const [old, canonical] of Object.entries(PRIORITY_MAP)) {
    const result = await Task.updateMany(
      { priority: old },
      { $set: { priority: canonical } }
    );
    if (result.modifiedCount > 0) {
      console.log(`  priority "${old}" → "${canonical}": ${result.modifiedCount} task(s)`);
      priorityFixed += result.modifiedCount;
    }
  }

  console.log(`\n✅ Migration complete. Status fixed: ${statusFixed}, Priority fixed: ${priorityFixed}`);
  await mongoose.disconnect();
  process.exit(0);
}

migrate().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
