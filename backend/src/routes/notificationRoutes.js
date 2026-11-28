const express = require('express');
const router = express.Router();

const {
    createNotification,
    getAllNotifications,
    getNotificationById,
    getUserNotifications,
    markAsRead,
    deleteNotification
} = require('../controllers/notificationController');

const { protect } = require('../middleware/authMiddleware');

/**
 * CREATE
 */
router.post('/', protect, createNotification);

/**
 * GET ALL
 */
router.get('/', protect, getAllNotifications);

/**
 * GET USER NOTIFICATIONS
 */
router.get('/me', protect, getUserNotifications);

/**
 * GET SINGLE
 */
router.get('/:id', protect, getNotificationById);

/**
 * MARK AS READ
 */
router.put('/:id/read', protect, markAsRead);

/**
 * DELETE
 */
router.delete('/:id', protect, deleteNotification);

module.exports = router;