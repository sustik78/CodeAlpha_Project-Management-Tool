const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

// Auth routes (prefix in app.js can be empty or /api, let's keep exact requested endpoints like POST /register directly)
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authController.logout);

// Helper routes for session checking and loading user list
router.get('/session', authController.checkSession);
router.get('/users', requireAuth, authController.getUsers);

module.exports = router;
