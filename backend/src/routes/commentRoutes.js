const express = require('express');
const router = express.Router();

const { addComment, getComments } = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

// add comment
router.post('/:taskId', protect, addComment);

// get comments
router.get('/:taskId', protect, getComments);

module.exports = router;