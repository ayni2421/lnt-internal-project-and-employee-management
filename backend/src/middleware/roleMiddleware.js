// Admin only
const adminOnly = (req, res, next) => {
    if (req.user.role !== 'Admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    next();
};

// Manager or Admin
const managerOrAdmin = (req, res, next) => {
    if (!['Admin', 'Manager'].includes(req.user.role)) {
        return res.status(403).json({ message: 'Access denied. Manager or Admin only.' });
    }
    next();
};

// Employee, Manager, or Admin
const employeeOrHigher = (req, res, next) => {
    if (!['Admin', 'Manager', 'Employee', 'Intern'].includes(req.user.role)) {
        return res.status(403).json({ message: 'Access denied. Employee or higher required.' });
    }
    next();
};

// Intern only
const internOnly = (req, res, next) => {
    if (req.user.role !== 'Intern') {
        return res.status(403).json({ message: 'Access denied. Intern only.' });
    }
    next();
};

module.exports = { adminOnly, managerOrAdmin, employeeOrHigher, internOnly };
