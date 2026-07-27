const { dbQuery } = require('../models/db');

/**
 * Get all comments for a specific task
 */
async function getCommentsByTask(req, res) {
  const { taskId } = req.params;

  try {
    const comments = await dbQuery.all(
      `SELECT comments.*, users.name AS user_name 
       FROM comments 
       LEFT JOIN users ON comments.user_id = users.id 
       WHERE comments.task_id = ? 
       ORDER BY comments.id ASC`,
      [taskId]
    );
    res.status(200).json(comments);
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Internal server error fetching comments.' });
  }
}

/**
 * Create a new comment on a task
 */
async function createComment(req, res) {
  const { task_id, comment } = req.body;
  const userId = req.session.user.id;
  const userName = req.session.user.name;

  if (!task_id || !comment || comment.trim() === '') {
    return res.status(400).json({ error: 'Task ID and comment content are required.' });
  }

  try {
    // Verify task exists
    const task = await dbQuery.get('SELECT title, project_id FROM tasks WHERE id = ?', [task_id]);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    // Insert comment
    const result = await dbQuery.run(
      'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
      [task_id, userId, comment.trim()]
    );

    // Fetch the newly created comment with the user's name
    const newComment = await dbQuery.get(
      `SELECT comments.*, users.name AS user_name 
       FROM comments 
       LEFT JOIN users ON comments.user_id = users.id 
       WHERE comments.id = ?`,
      [result.id]
    );

    // Emit Socket.io real-time notification
    const io = req.app.get('io');
    if (io) {
      io.emit('notification', {
        type: 'COMMENT_ADDED',
        message: `New comment by ${userName} on task "${task.title}".`,
        taskId: task_id,
        projectId: task.project_id
      });
    }

    res.status(201).json(newComment);
  } catch (error) {
    console.error('Error creating comment:', error);
    res.status(500).json({ error: 'Internal server error adding comment.' });
  }
}

module.exports = {
  getCommentsByTask,
  createComment
};
