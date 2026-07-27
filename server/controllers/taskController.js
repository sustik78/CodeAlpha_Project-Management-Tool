const { dbQuery } = require('../models/db');

/**
 * Get all tasks for a specific project
 */
async function getTasksByProject(req, res) {
  const { projectId } = req.params;

  try {
    // Left join users table to fetch the name of the assigned user
    const tasks = await dbQuery.all(
      `SELECT tasks.*, users.name AS assigned_user_name 
       FROM tasks 
       LEFT JOIN users ON tasks.assigned_user = users.id 
       WHERE tasks.project_id = ? 
       ORDER BY tasks.id DESC`,
      [projectId]
    );
    res.status(200).json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Internal server error fetching tasks.' });
  }
}

/**
 * Create a new task
 */
async function createTask(req, res) {
  const { project_id, assigned_user, title, description, status, due_date } = req.body;

  // Validate fields
  if (!project_id || !title || title.trim() === '') {
    return res.status(400).json({ error: 'Project ID and task title are required.' });
  }

  // Validate status
  const validStatuses = ['To Do', 'In Progress', 'Completed'];
  const taskStatus = status && validStatuses.includes(status) ? status : 'To Do';

  try {
    // Verify project exists
    const project = await dbQuery.get('SELECT id FROM projects WHERE id = ?', [project_id]);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // Insert task
    const assignedId = assigned_user && assigned_user !== '' ? parseInt(assigned_user) : null;
    const result = await dbQuery.run(
      `INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [project_id, assignedId, title.trim(), description ? description.trim() : '', taskStatus, due_date || '']
    );

    // Fetch new task details with assigned user name
    const newTask = await dbQuery.get(
      `SELECT tasks.*, users.name AS assigned_user_name 
       FROM tasks 
       LEFT JOIN users ON tasks.assigned_user = users.id 
       WHERE tasks.id = ?`,
      [result.id]
    );

    // Emit Socket.io real-time notification if user is assigned
    if (newTask.assigned_user_name) {
      const io = req.app.get('io');
      if (io) {
        io.emit('notification', {
          type: 'TASK_ASSIGNED',
          message: `Task "${newTask.title}" has been assigned to ${newTask.assigned_user_name}.`,
          projectId: project_id
        });
      }
    }

    res.status(201).json(newTask);
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Internal server error creating task.' });
  }
}

/**
 * Edit an existing task
 */
async function updateTask(req, res) {
  const { id } = req.params;
  const { title, description, assigned_user, status, due_date } = req.body;

  if (!title || title.trim() === '') {
    return res.status(400).json({ error: 'Task title is required.' });
  }

  // Validate status
  const validStatuses = ['To Do', 'In Progress', 'Completed'];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid task status.' });
  }

  try {
    // Verify task exists
    const task = await dbQuery.get('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    const assignedId = assigned_user && assigned_user !== '' ? parseInt(assigned_user) : null;
    const taskStatus = status || task.status;

    // Check if assignment changed for notification
    const wasAssigned = task.assigned_user;
    
    await dbQuery.run(
      `UPDATE tasks 
       SET title = ?, description = ?, assigned_user = ?, status = ?, due_date = ? 
       WHERE id = ?`,
      [title.trim(), description ? description.trim() : '', assignedId, taskStatus, due_date || '', id]
    );

    // Fetch updated task with assigned user name
    const updatedTask = await dbQuery.get(
      `SELECT tasks.*, users.name AS assigned_user_name 
       FROM tasks 
       LEFT JOIN users ON tasks.assigned_user = users.id 
       WHERE tasks.id = ?`,
      [id]
    );

    // Notify if a user was newly assigned or changed
    if (updatedTask.assigned_user && updatedTask.assigned_user !== wasAssigned && updatedTask.assigned_user_name) {
      const io = req.app.get('io');
      if (io) {
        io.emit('notification', {
          type: 'TASK_ASSIGNED',
          message: `Task "${updatedTask.title}" has been assigned to ${updatedTask.assigned_user_name}.`,
          projectId: updatedTask.project_id
        });
      }
    }

    res.status(200).json(updatedTask);
  } catch (error) {
    console.error('Error updating task:', error);
    res.status(500).json({ error: 'Internal server error updating task.' });
  }
}

/**
 * Delete a task
 */
async function deleteTask(req, res) {
  const { id } = req.params;

  try {
    const task = await dbQuery.get('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!task) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    await dbQuery.run('DELETE FROM tasks WHERE id = ?', [id]);
    res.status(200).json({ message: 'Task deleted successfully.' });
  } catch (error) {
    console.error('Error deleting task:', error);
    res.status(500).json({ error: 'Internal server error deleting task.' });
  }
}

module.exports = {
  getTasksByProject,
  createTask,
  updateTask,
  deleteTask
};
