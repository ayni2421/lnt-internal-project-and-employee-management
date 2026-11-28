const mongoose = require("mongoose");

const logSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["PROJECT_LOG", "PROJECT_UPDATE", "GENERAL"],
      default: "PROJECT_LOG",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.models.Log || mongoose.model("Log", logSchema);
