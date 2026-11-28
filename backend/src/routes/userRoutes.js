const express = require('express');
const router = express.Router();
const { getUsers, createUser, updateUser, deleteUser, resetPassword } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly, managerOrAdmin, employeeOrHigher, internOnly } = require('../middleware/roleMiddleware');

// All routes require authentication
router.use(protect);

// ============ ADMIN ONLY ============
router.delete('/:id', adminOnly, deleteUser);

// ============ MANAGER OR ADMIN ============
router.get('/', managerOrAdmin, getUsers);
router.post('/', managerOrAdmin, createUser);
router.put('/:id', managerOrAdmin, updateUser);
router.post('/:id/reset-password', managerOrAdmin, resetPassword);

// ============ INTERN PROFILE ============
router.get('/intern/profile', internOnly, (req, res) => {
    res.json({ user: req.user });
});

module.exports = router;
