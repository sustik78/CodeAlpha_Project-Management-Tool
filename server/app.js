const express = require('express');
const session = require('express-session');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

// Initialize database (runs DB verification and preloading)
require('./models/db');

const app = express();
const server = http.createServer(app);

// Setup Socket.io for real-time notifications
const io = socketIo(server);

// Share io with express controllers
app.set('io', io);

// Handle Socket.io connections
io.on('connection', (socket) => {
  console.log('Client connected to Socket.io:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected from Socket.io:', socket.id);
  });
});

// Parse incoming request bodies (JSON and urlencoded form data)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure Express session middleware
app.use(
  session({
    secret: 'codealpha-pm-tool-super-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true if using HTTPS in production
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: 'lax'
    }
  })
);

// Import API routes
const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const taskRoutes = require('./routes/tasks');
const commentRoutes = require('./routes/comments');

// Mount routes directly to match the requested endpoints
app.use('/', authRoutes); // Handles /register, /login, /logout, /session, /users
app.use('/projects', projectRoutes); // Handles GET/POST /projects, PUT/DELETE /projects/:id
app.use('/tasks', taskRoutes); // Handles GET /tasks/:projectId, POST /tasks, PUT/DELETE /tasks/:id
app.use('/comments', commentRoutes); // Handles POST /comments, GET /comments/:taskId

// Serve frontend static assets from client folder
app.use(express.static(path.join(__dirname, '../client')));

// Catch-all route to serve index.html for index URL access
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Simple error handler middleware
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'A server error occurred. Please try again.' });
});

// Start the server
const PORT = process.env.PORT || 3080;
server.listen(PORT, () => {
  console.log(`=====================================================`);
  console.log(`CodeAlpha Project Management Tool Server is running.`);
  console.log(`Access the application at: http://localhost:${PORT}`);
  console.log(`=====================================================`);
});
