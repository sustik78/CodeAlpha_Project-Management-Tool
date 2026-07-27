const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { requireAuth } = require('../middleware/auth');

// Protect all project routes
router.use(requireAuth);

// Routes mapped to controllers
router.get('/', projectController.getProjects);
router.post('/', projectController.createProject);
router.put('/:id', projectController.updateProject);
router.delete('/:id', projectController.deleteProject);

// Helper endpoints
router.get('/stats/summary', projectController.getDashboardStats); // Stats for dashboard
router.get('/:id', projectController.getProjectById); // Details of a single project

module.exports = router;
