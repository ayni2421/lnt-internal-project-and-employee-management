const Task = require('../models/task');
const Project = require('../models/Project');
const User = require('../models/User');

// TASK 1: Get logged-in user's personal dashboard
const getMyDashboard = async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Get user's recent tasks (last 10)
        const recentTasks = await Task.find({ assignedTo: userId })
            .populate('project', 'title')
            .sort({ createdAt: -1 })
            .limit(10);
        
        // Count tasks by status (enum is now canonical: todo / in_progress / done)
        const completedCount = await Task.countDocuments({ assignedTo: userId, status: 'done' });
        const pendingCount = await Task.countDocuments({ assignedTo: userId, status: 'todo' });
        const inProgressCount = await Task.countDocuments({ assignedTo: userId, status: 'in_progress' });
        
        res.json({
            success: true,
            dashboard: {
                recentTasks,
                completedCount,
                pendingCount,
                inProgressCount,
                totalTasks: completedCount + pendingCount + inProgressCount
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// TASK 2: Get dashboard statistics (filtered by user role)
const getDashboardStats = async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        let projectFilter = { isActive: true };
        let taskFilter = {};

        if (userRole === 'Manager') {
            projectFilter = {
                isActive: true,
                $or: [{ createdBy: userId }, { managerId: userId }]
            };
            const managerProjects = await Project.find(projectFilter).select('_id');
            const projectIds = managerProjects.map(p => p._id);
            taskFilter = { project: { $in: projectIds } };
        } else if (userRole === 'Employee' || userRole === 'Intern') {
            taskFilter = { assignedTo: userId };
            projectFilter = { _id: null };
        }
        // Admin: no filter

        const totalProjects = await Project.countDocuments(projectFilter);
        const totalTasks = await Task.countDocuments(taskFilter);
        const completedTasks = await Task.countDocuments({ ...taskFilter, status: 'done' });
        const pendingTasks = await Task.countDocuments({ ...taskFilter, status: 'todo' });
        const inProgressTasks = await Task.countDocuments({ ...taskFilter, status: 'in_progress' });
        const totalUsers = await User.countDocuments({ isActive: true });
        const completedProjects = await Project.countDocuments({ ...projectFilter, status: 'Completed' });
        const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        res.json({
            success: true,
            stats: {
                totalProjects,
                totalTasks,
                completedTasks,
                pendingTasks,
                inProgressTasks,
                totalUsers,
                completedProjects,
                activeTasks: totalTasks - completedTasks,
                completionRate
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// TASK 3: Get all tasks for a specific user (Manager/Admin only)
const getUserTasks = async (req, res) => {
    try {
        const userId = req.params.id;
        const tasks = await Task.find({ assignedTo: userId })
            .populate('project', 'title')
            .sort({ createdAt: -1 });
        res.json({ success: true, count: tasks.length, tasks });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// TASK 4: Get completed tasks for a specific user
const getUserCompletedTasks = async (req, res) => {
    try {
        const userId = req.params.id;
        const tasks = await Task.find({ assignedTo: userId, status: 'done' })
            .populate('project', 'title');
        res.json({ success: true, count: tasks.length, tasks });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// TASK 5: Get task statistics per user (Manager/Admin only)
const getTasksPerUser = async (req, res) => {
    try {
        const userId = req.user.id;
        const userRole = req.user.role;

        let userFilter = {};

        if (userRole === 'Manager') {
            const managerProjects = await Project.find({
                $or: [{ createdBy: userId }, { managerId: userId }]
            }).select('members');

            const userIds = new Set();
            managerProjects.forEach(project => {
                project.members.forEach(memberId => userIds.add(memberId.toString()));
            });
            userFilter = { _id: { $in: Array.from(userIds) } };
        }
        // Admin sees all users

        const users = await User.find(userFilter).select('name email role');

        const tasksPerUser = await Promise.all(users.map(async (user) => {
            const totalTasks = await Task.countDocuments({ assignedTo: user._id });
            const completedTasks = await Task.countDocuments({ assignedTo: user._id, status: 'done' });
            const pendingTasks = await Task.countDocuments({ assignedTo: user._id, status: 'todo' });

            return {
                userId: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                totalTasks,
                completedTasks,
                pendingTasks,
                completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
            };
        }));

        res.json({ success: true, tasksPerUser });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    getMyDashboard,
    getDashboardStats,
    getUserTasks,
    getUserCompletedTasks,
    getTasksPerUser
};
