const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { requireAuth } = require('../middleware/auth');

// Protect all comment routes
router.use(requireAuth);

// Routes mapping
router.post('/', commentController.createComment);
router.get('/:taskId', commentController.getCommentsByTask);

module.exports = router;
