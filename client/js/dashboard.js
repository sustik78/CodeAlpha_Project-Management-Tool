/**
 * Dashboard Frontend Controller Script
 */

let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
  // Check session first
  checkSession();

  // Initialize Socket.io connection for real-time notifications
  initSocketIO();
});

/**
 * Check if user is logged in
 */
async function checkSession() {
  try {
    const response = await fetch('/session');
    const data = await response.json();

    if (!data.loggedIn) {
      window.location.href = 'login.html';
      return;
    }

    currentUser = data.user;
    document.getElementById('userNameDisplay').textContent = `Hi, ${currentUser.name}`;

    // Load page data
    loadStats();
    loadProjects();
  } catch (err) {
    console.error('Session check failed:', err);
    window.location.href = 'login.html';
  }
}

/**
 * Initialize Socket.io listener for notifications
 */
function initSocketIO() {
  if (typeof io !== 'undefined') {
    const socket = io();

    socket.on('notification', (data) => {
      console.log('Notification received:', data);
      
      // Construct a friendly message
      let msg = data.message;
      showToast(msg, data.type);

      // Reload dashboard statistics and list as changes occur in real-time
      loadStats();
      loadProjects();
    });
  }
}

/**
 * Show a floating toast notification
 */
function showToast(message, type) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type === 'COMMENT_ADDED' ? 'comment-alert' : ''}`;
  toast.innerHTML = `
    <div class="toast-message">${message}</div>
    <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(toast);

  // Fallback to remove element if CSS animation ends
  setTimeout(() => {
    if (toast.parentNode) {
      toast.remove();
    }
  }, 5000);
}

/**
 * Fetch and display dashboard stats
 */
async function loadStats() {
  try {
    const response = await fetch('/projects/stats/summary');
    if (!response.ok) throw new Error('Stats request failed');
    const stats = await response.json();

    document.getElementById('stat-total-projects').textContent = stats.totalProjects;
    document.getElementById('stat-pending-tasks').textContent = stats.pendingTasks;
    document.getElementById('stat-completed-tasks').textContent = stats.tasksCompleted;
    document.getElementById('stat-total-tasks').textContent = stats.totalTasks;
  } catch (err) {
    console.error('Error loading stats:', err);
  }
}

/**
 * Fetch and render all projects
 */
async function loadProjects() {
  const container = document.getElementById('projectsContainer');
  if (!container) return;

  try {
    const response = await fetch('/projects');
    if (!response.ok) throw new Error('Projects request failed');
    const projects = await response.json();

    if (projects.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No Projects Found</h3>
          <p>Create your first project by clicking the "+ Create Project" button above!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = projects.map(project => {
      const createdDate = new Date(project.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });

      return `
        <div class="project-card" id="project-card-${project.id}">
          <div class="project-card-header">
            <a href="project.html?id=${project.id}" class="project-title-link">${escapeHTML(project.name)}</a>
            <p class="project-description">${escapeHTML(project.description) || '<i>No description provided.</i>'}</p>
          </div>
          <div class="project-footer">
            <span>Created: ${createdDate}</span>
            <div class="project-actions">
              <button class="btn btn-secondary btn-sm" onclick="openEditProjectModal(${project.id}, '${escapeQuote(project.name)}', '${escapeQuote(project.description)}')">Edit</button>
              <button class="btn btn-danger btn-sm" onclick="deleteProject(${project.id})">Delete</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Error loading projects:', err);
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1; color: var(--danger);">
        <h3>Error Loading Projects</h3>
        <p>Could not retrieve project data. Please try again later.</p>
      </div>
    `;
  }
}

/**
 * Modal Handling Operations
 */
const modal = document.getElementById('projectModal');
const modalTitle = document.getElementById('modalTitle');
const projectIdInput = document.getElementById('projectIdInput');
const projectNameInput = document.getElementById('projectName');
const projectDescInput = document.getElementById('projectDesc');
const modalAlert = document.getElementById('modalAlert');

function openCreateProjectModal() {
  modalTitle.textContent = 'Create New Project';
  projectIdInput.value = '';
  projectNameInput.value = '';
  projectDescInput.value = '';
  modalAlert.style.display = 'none';
  modal.style.display = 'flex';
}

function openEditProjectModal(id, name, description) {
  modalTitle.textContent = 'Edit Project Details';
  projectIdInput.value = id;
  projectNameInput.value = name;
  projectDescInput.value = description;
  modalAlert.style.display = 'none';
  modal.style.display = 'flex';
}

function closeProjectModal() {
  modal.style.display = 'none';
}

/**
 * Handle form submission inside project modal (Create/Update)
 */
async function submitProjectForm() {
  const id = projectIdInput.value;
  const name = projectNameInput.value.trim();
  const description = projectDescInput.value.trim();

  if (!name) {
    modalAlert.textContent = 'Project name is required.';
    modalAlert.style.display = 'block';
    return;
  }

  const url = id ? `/projects/${id}` : '/projects';
  const method = id ? 'PUT' : 'POST';

  try {
    const response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description })
    });

    const data = await response.json();

    if (response.ok) {
      closeProjectModal();
      loadStats();
      loadProjects();
    } else {
      modalAlert.textContent = data.error || 'Failed to save project. Please check input details.';
      modalAlert.style.display = 'block';
    }
  } catch (err) {
    console.error('Submit project error:', err);
    modalAlert.textContent = 'An error occurred. Please try again.';
    modalAlert.style.display = 'block';
  }
}

/**
 * Delete Project after Confirmation
 */
async function deleteProject(id) {
  if (!confirm('Are you sure you want to delete this project? All tasks and comments inside it will be permanently deleted.')) {
    return;
  }

  try {
    const response = await fetch(`/projects/${id}`, {
      method: 'DELETE'
    });

    const data = await response.json();

    if (response.ok) {
      loadStats();
      loadProjects();
    } else {
      alert(data.error || 'Failed to delete project.');
    }
  } catch (err) {
    console.error('Delete project error:', err);
    alert('An error occurred during deletion.');
  }
}

/**
 * HTML Escaping helpers to prevent XSS
 */
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeQuote(str) {
  if (!str) return '';
  return str
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
}
