const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: [
        "TASK_CREATED",
        "TASK_ASSIGNED",
        "TASK_UPDATED",
        "COMMENT_ADDED",
        "GENERAL",
      ],
      default: "GENERAL",
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

module.exports =
  mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);
