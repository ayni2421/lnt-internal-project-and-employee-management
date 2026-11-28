const Notification = require('../models/notification');

/**
 * CREATE NOTIFICATION
 */
const createNotification = async (req, res) => {
    try {
        const { message, userId } = req.body;

        if (!message || !userId) {
            return res.status(400).json({
                message: 'Message and userId are required'
            });
        }

        const notification = await Notification.create({
            message,
            user: userId
        });

        res.status(201).json(notification);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * GET ALL NOTIFICATIONS (ADMIN)
 */
const getAllNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find()
            .populate('user', 'name email')
            .sort({ createdAt: -1 });

        res.json(notifications);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * GET SINGLE NOTIFICATION
 */
const getNotificationById = async (req, res) => {
    try {
        const notification = await Notification.findById(req.params.id)
            .populate('user', 'name email');

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        res.json(notification);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * GET USER NOTIFICATIONS
 */
const getUserNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ user: req.user._id })
            .sort({ createdAt: -1 });

        res.json(notifications);

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * MARK AS READ
 */
const markAsRead = async (req, res) => {
    try {
        const notification = await Notification.findById(req.params.id);

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        notification.isRead = true;
        await notification.save();

        res.json({
            message: 'Marked as read',
            notification
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

/**
 * DELETE NOTIFICATION
 */
const deleteNotification = async (req, res) => {
    try {
        const notification = await Notification.findById(req.params.id);

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        await notification.deleteOne();

        res.json({ message: 'Notification deleted' });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createNotification,
    getAllNotifications,
    getNotificationById,
    getUserNotifications,
    markAsRead,
    deleteNotification
};