const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');

// Toggle user active status (Admin only)
router.patch('/users/:id/toggle-status', protect, async (req, res) => {
  try {
    // Check if current user is Admin
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only Admin can toggle user status' 
      });
    }

    const targetUserId = req.params.id;
    
    // Prevent admin from deactivating themselves
    if (req.user.id === targetUserId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot deactivate your own account' 
      });
    }

    const user = await User.findById(targetUserId);
    
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Toggle the active status
    user.isActive = !user.isActive;
    await user.save();

    res.json({ 
      success: true, 
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });

  } catch (error) {
    console.error('Error toggling user status:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error' 
    });
  }
});

module.exports = router;
