const express = require('express');
const router = express.Router();
const {
    getMyDashboard,
    getDashboardStats,
    getUserTasks,
    getUserCompletedTasks,
    getTasksPerUser
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly, managerOrAdmin } = require('../middleware/roleMiddleware');

// All routes require authentication
router.use(protect);

// TASK 1: Any logged-in user can see their own dashboard
router.get('/my-dashboard', getMyDashboard);

// TASK 3 & 4: Manager or Admin can track users
router.get('/users/:id/tasks', managerOrAdmin, getUserTasks);
router.get('/users/:id/completed-tasks', managerOrAdmin, getUserCompletedTasks);

// TASK 2: Statistics - the controller filters the numbers by the caller's role
// (employees/interns see their own tasks, managers their own projects, admins all)
router.get('/stats', getDashboardStats);

// TASK 5: Task counts per user - manager/admin only
router.get('/tasks-per-user', managerOrAdmin, getTasksPerUser);

module.exports = router;
