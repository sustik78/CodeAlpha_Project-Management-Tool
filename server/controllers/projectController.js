const { dbQuery } = require('../models/db');

/**
 * Get all projects
 */
async function getProjects(req, res) {
  try {
    const projects = await dbQuery.all('SELECT id, name, description, created_at FROM projects ORDER BY id DESC');
    res.status(200).json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ error: 'Internal server error fetching projects.' });
  }
}

/**
 * Get details of a single project (including info if needed)
 */
async function getProjectById(req, res) {
  const { id } = req.params;
  try {
    const project = await dbQuery.get('SELECT * FROM projects WHERE id = ?', [id]);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    res.status(200).json(project);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ error: 'Internal server error fetching project.' });
  }
}

/**
 * Create a new project
 */
async function createProject(req, res) {
  const { name, description } = req.body;

  if (!name || name.trim() === '') {
    return res.status(400).json({ error: 'Project name is required.' });
  }

  try {
    const result = await dbQuery.run(
      'INSERT INTO projects (name, description) VALUES (?, ?)',
      [name.trim(), description ? description.trim() : '']
    );
    const newProject = await dbQuery.get('SELECT * FROM projects WHERE id = ?', [result.id]);
    res.status(201).json(newProject);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Internal server error creating project.' });
  }
}

/**
 * Edit an existing project (name and description)
 */
async function updateProject(req, res) {
  const { id } = req.params;
  const { name, description } = req.body;

  if (!name || name.trim() === '') {
    return res.status(400).json({ error: 'Project name is required.' });
  }

  try {
    const project = await dbQuery.get('SELECT * FROM projects WHERE id = ?', [id]);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    await dbQuery.run(
      'UPDATE projects SET name = ?, description = ? WHERE id = ?',
      [name.trim(), description ? description.trim() : '', id]
    );

    const updatedProject = await dbQuery.get('SELECT * FROM projects WHERE id = ?', [id]);
    res.status(200).json(updatedProject);
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Internal server error updating project.' });
  }
}

/**
 * Delete a project
 */
async function deleteProject(req, res) {
  const { id } = req.params;

  try {
    const project = await dbQuery.get('SELECT * FROM projects WHERE id = ?', [id]);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }

    // SQLite cascade delete will remove tasks and comments automatically if foreign keys are active
    await dbQuery.run('DELETE FROM projects WHERE id = ?', [id]);
    res.status(200).json({ message: 'Project and all associated tasks deleted successfully.' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Internal server error deleting project.' });
  }
}

/**
 * Get dashboard statistics
 */
async function getDashboardStats(req, res) {
  try {
    const projCount = await dbQuery.get('SELECT COUNT(*) as totalProjects FROM projects');
    const taskCount = await dbQuery.get('SELECT COUNT(*) as totalTasks FROM tasks');
    const completedCount = await dbQuery.get("SELECT COUNT(*) as completedTasks FROM tasks WHERE status = 'Completed'");
    const pendingCount = await dbQuery.get("SELECT COUNT(*) as pendingTasks FROM tasks WHERE status IN ('To Do', 'In Progress')");

    res.status(200).json({
      totalProjects: projCount.totalProjects,
      totalTasks: taskCount.totalTasks,
      tasksCompleted: completedCount.completedTasks,
      pendingTasks: pendingCount.pendingTasks
    });
  } catch (error) {
    console.error('Error getting dashboard stats:', error);
    res.status(500).json({ error: 'Internal server error fetching dashboard statistics.' });
  }
}

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
  getDashboardStats
};
