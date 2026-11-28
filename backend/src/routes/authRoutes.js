const express = require('express');
const router = express.Router();

const { login, register, getUsers, changePassword, resetPassword } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly, managerOrAdmin } = require('../middleware/roleMiddleware');

// NO public registration: only Manager/Admin can create users
router.post('/register', protect, managerOrAdmin, register);

router.post('/login', login);

router.get('/users', protect, adminOnly, getUsers);

router.get('/profile', protect, (req, res) => {
    res.json({ success: true, user: req.user });
});
router.post('/change-password', protect, changePassword);

router.post('/reset-password', resetPassword);

module.exports = router;