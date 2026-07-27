/**
 * Project Board Frontend Controller Script
 */

let currentProjectId = null;
let currentUser = null;
let usersList = []; // Caches registered users

document.addEventListener('DOMContentLoaded', () => {
  // Parse project ID from URL query parameters
  const urlParams = new URLSearchParams(window.location.search);
  currentProjectId = urlParams.get('id');

  if (!currentProjectId) {
    window.location.href = 'dashboard.html';
    return;
  }

  // Verify Session and load page data
  checkSession();

  // Initialize Socket.io connection for real-time notifications
  initSocketIO();
});

/**
 * Check if user is logged in and authenticated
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

    // Load project info, user directory list, and tasks
    loadProjectDetails();
    await loadUsers(); // Must load users before tasks to populate task assignment cache
    loadTasks();
  } catch (err) {
    console.error('Session check failed:', err);
    window.location.href = 'login.html';
  }
}

/**
 * Fetch project details (title and description)
 */
async function loadProjectDetails() {
  try {
    const response = await fetch(`/projects/${currentProjectId}`);
    if (!response.ok) {
      alert('Project not found or you are unauthorized.');
      window.location.href = 'dashboard.html';
      return;
    }
    const project = await response.json();
    document.getElementById('boardProjectName').textContent = project.name;
    document.getElementById('boardProjectDesc').textContent = project.description || 'No description provided.';
  } catch (err) {
    console.error('Error fetching project details:', err);
  }
}

/**
 * Fetch all registered users to cache them for task dropdown assignment
 */
async function loadUsers() {
  try {
    const response = await fetch('/users');
    if (!response.ok) throw new Error('Users retrieval failed');
    usersList = await response.json();

    // Populate task modal assignee dropdown selector
    const assigneeSelect = document.getElementById('taskAssignee');
    assigneeSelect.innerHTML = '<option value="">-- Select Teammate --</option>' +
      usersList.map(user => `<option value="${user.id}">${escapeHTML(user.name)} (${escapeHTML(user.email)})</option>`).join('');
  } catch (err) {
    console.error('Error loading users list:', err);
  }
}

/**
 * Fetch all tasks for the current project and split them into columns
 */
async function loadTasks() {
  try {
    const response = await fetch(`/tasks/${currentProjectId}`);
    if (!response.ok) throw new Error('Tasks query failed');
    const tasks = await response.json();

    // Reset columns UI content
    const todoCards = document.getElementById('column-todo-cards');
    const progressCards = document.getElementById('column-inprogress-cards');
    const completedCards = document.getElementById('column-completed-cards');

    todoCards.innerHTML = '';
    progressCards.innerHTML = '';
    completedCards.innerHTML = '';

    let todoCount = 0;
    let progressCount = 0;
    let completedCount = 0;

    tasks.forEach(task => {
      // Determine if task is overdue
      let isOverdue = false;
      if (task.due_date && task.status !== 'Completed') {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDateObj = new Date(task.due_date);
        dueDateObj.setHours(0, 0, 0, 0);
        isOverdue = dueDateObj < today;
      }

      // Format date for visual representation
      const formattedDate = task.due_date ? new Date(task.due_date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }) : 'No due date';

      // HTML template for the task card
      const taskCardHTML = `
        <div class="task-card" id="task-card-${task.id}">
          <div class="task-card-header">
            <span class="task-title">${escapeHTML(task.title)}</span>
          </div>
          <p class="task-desc">${escapeHTML(task.description) || '<i>No description</i>'}</p>
          
          <div class="task-meta">
            <div class="task-assignee">
              <span class="icon">${task.assigned_user_name ? getInitials(task.assigned_user_name) : '?'}</span>
              <span>Assigned: ${task.assigned_user_name ? escapeHTML(task.assigned_user_name) : '<i>Unassigned</i>'}</span>
            </div>
            <div class="task-due ${isOverdue ? 'overdue' : ''}">
              <span>📅 ${isOverdue ? 'Overdue: ' : 'Due: '}${formattedDate}</span>
            </div>
          </div>
          
          <div class="task-actions-row">
            <!-- Inline Status Dropdown Switcher -->
            <select class="task-status-dropdown" onchange="updateTaskStatus(${task.id}, '${escapeQuote(task.title)}', '${escapeQuote(task.description || '')}', ${task.assigned_user || 'null'}, '${task.due_date || ''}', this.value)">
              <option value="To Do" ${task.status === 'To Do' ? 'selected' : ''}>To Do</option>
              <option value="In Progress" ${task.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
              <option value="Completed" ${task.status === 'Completed' ? 'selected' : ''}>Completed</option>
            </select>
            
            <div class="task-buttons">
              <button class="btn btn-secondary btn-sm" style="padding: 0.25rem 0.5rem;" onclick="openCommentsModal(${task.id}, '${escapeQuote(task.title)}')">💬 Comments</button>
              <button class="btn btn-secondary btn-sm" style="padding: 0.25rem 0.5rem;" onclick="openEditTaskModal(${task.id}, '${escapeQuote(task.title)}', '${escapeQuote(task.description || '')}', '${task.assigned_user || ''}', '${task.due_date || ''}', '${task.status}')">Edit</button>
              <button class="btn btn-danger btn-sm" style="padding: 0.25rem 0.5rem;" onclick="deleteTask(${task.id})">Delete</button>
            </div>
          </div>
        </div>
      `;

      // Distribute tasks
      if (task.status === 'To Do') {
        todoCards.innerHTML += taskCardHTML;
        todoCount++;
      } else if (task.status === 'In Progress') {
        progressCards.innerHTML += taskCardHTML;
        progressCount++;
      } else if (task.status === 'Completed') {
        completedCards.innerHTML += taskCardHTML;
        completedCount++;
      }
    });

    // Update headers count badge
    document.getElementById('count-todo').textContent = todoCount;
    document.getElementById('count-inprogress').textContent = progressCount;
    document.getElementById('count-completed').textContent = completedCount;

    // Show empty column alerts if no tasks
    if (todoCount === 0) todoCards.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; font-style: italic; text-align: center; padding: 1rem 0;">No tasks</div>';
    if (progressCount === 0) progressCards.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; font-style: italic; text-align: center; padding: 1rem 0;">No tasks</div>';
    if (completedCount === 0) completedCards.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; font-style: italic; text-align: center; padding: 1rem 0;">No tasks</div>';

  } catch (err) {
    console.error('Error rendering tasks:', err);
  }
}

/**
 * Handle quick inline task status dropdown updates
 */
async function updateTaskStatus(taskId, title, description, assignedUser, dueDate, newStatus) {
  try {
    const response = await fetch(`/tasks/${taskId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        assigned_user: assignedUser,
        due_date: dueDate,
        status: newStatus
      })
    });

    if (response.ok) {
      loadTasks();
    } else {
      const data = await response.json();
      alert(data.error || 'Failed to update task status.');
      loadTasks(); // Reset dropdown state in case of failure
    }
  } catch (err) {
    console.error('Status dropdown update error:', err);
    alert('An error occurred. Resetting task board view.');
    loadTasks();
  }
}

/**
 * Modal Operations for Task Addition / Editing
 */
const taskModal = document.getElementById('taskModal');
const taskModalTitle = document.getElementById('taskModalTitle');
const taskIdInput = document.getElementById('taskIdInput');
const taskTitleInput = document.getElementById('taskTitle');
const taskDescInput = document.getElementById('taskDesc');
const taskAssigneeInput = document.getElementById('taskAssignee');
const taskDueDateInput = document.getElementById('taskDueDate');
const taskStatusInput = document.getElementById('taskStatus');
const taskModalAlert = document.getElementById('taskModalAlert');

function openAddTaskModal() {
  taskModalTitle.textContent = 'Add New Task';
  taskIdInput.value = '';
  taskTitleInput.value = '';
  taskDescInput.value = '';
  taskAssigneeInput.value = '';
  taskDueDateInput.value = '';
  taskStatusInput.value = 'To Do';
  taskStatusInput.parentElement.style.display = 'flex'; // Show status dropdown
  taskModalAlert.style.display = 'none';
  taskModal.style.display = 'flex';
}

function openEditTaskModal(id, title, desc, assignee, date, status) {
  taskModalTitle.textContent = 'Edit Task Details';
  taskIdInput.value = id;
  taskTitleInput.value = title;
  taskDescInput.value = desc;
  taskAssigneeInput.value = assignee || '';
  taskDueDateInput.value = date || '';
  taskStatusInput.value = status;
  taskModalAlert.style.display = 'none';
  taskModal.style.display = 'flex';
}

function closeTaskModal() {
  taskModal.style.display = 'none';
}

/**
 * Save task details (Create / Update)
 */
async function submitTaskForm() {
  const id = taskIdInput.value;
  const title = taskTitleInput.value.trim();
  const description = taskDescInput.value.trim();
  const assigned_user = taskAssigneeInput.value;
  const due_date = taskDueDateInput.value;
  const status = taskStatusInput.value;

  if (!title) {
    taskModalAlert.textContent = 'Task title is required.';
    taskModalAlert.style.display = 'block';
    return;
  }

  const url = id ? `/tasks/${id}` : '/tasks';
  const method = id ? 'PUT' : 'POST';

  // Request Payload
  const payload = {
    project_id: currentProjectId,
    title,
    description,
    assigned_user: assigned_user === '' ? null : parseInt(assigned_user),
    due_date,
    status
  };

  try {
    const response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (response.ok) {
      closeTaskModal();
      loadTasks();
    } else {
      taskModalAlert.textContent = data.error || 'Failed to save task. Verify credentials.';
      taskModalAlert.style.display = 'block';
    }
  } catch (err) {
    console.error('Submit task error:', err);
    taskModalAlert.textContent = 'A network error occurred. Please try again.';
    taskModalAlert.style.display = 'block';
  }
}

/**
 * Delete a Task from the Board
 */
async function deleteTask(id) {
  if (!confirm('Are you sure you want to delete this task? This action is irreversible.')) {
    return;
  }

  try {
    const response = await fetch(`/tasks/${id}`, {
      method: 'DELETE'
    });

    if (response.ok) {
      loadTasks();
    } else {
      const data = await response.json();
      alert(data.error || 'Failed to delete task.');
    }
  } catch (err) {
    console.error('Delete task error:', err);
    alert('An error occurred during deletion.');
  }
}

/**
 * Task Comment Modals Handlers
 */
const commentsModal = document.getElementById('commentsModal');
const commentTaskTitle = document.getElementById('commentTaskTitle');
const commentsList = document.getElementById('commentsList');
const commentTaskIdInput = document.getElementById('commentTaskIdInput');
const newCommentText = document.getElementById('newCommentText');

async function openCommentsModal(taskId, taskTitle) {
  commentTaskIdInput.value = taskId;
  commentTaskTitle.innerHTML = `Discussion for: <strong>${escapeHTML(taskTitle)}</strong>`;
  newCommentText.value = '';
  commentsList.innerHTML = '<div class="no-comments">Loading discussions...</div>';
  
  commentsModal.style.display = 'flex';
  
  // Load existing comments
  loadComments(taskId);
}

function closeCommentsModal() {
  commentsModal.style.display = 'none';
}

/**
 * Fetch and render all comments for a task
 */
async function loadComments(taskId) {
  try {
    const response = await fetch(`/comments/${taskId}`);
    if (!response.ok) throw new Error('Comments query failed');
    const comments = await response.json();

    if (comments.length === 0) {
      commentsList.innerHTML = '<div class="no-comments">No comments yet. Start the conversation!</div>';
      return;
    }

    commentsList.innerHTML = comments.map(comment => {
      const commentTime = new Date(comment.created_at).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      return `
        <div class="comment-item">
          <div class="comment-meta">
            <span class="comment-user">${escapeHTML(comment.user_name)}</span>
            <span>${commentTime}</span>
          </div>
          <div class="comment-text">${escapeHTML(comment.comment)}</div>
        </div>
      `;
    }).join('');

    // Scroll comment feed to bottom
    commentsList.scrollTop = commentsList.scrollHeight;
  } catch (err) {
    console.error('Error fetching comments:', err);
    commentsList.innerHTML = '<div class="no-comments" style="color: var(--danger);">Failed to retrieve comments.</div>';
  }
}

/**
 * Post a new comment
 */
async function submitComment() {
  const taskId = commentTaskIdInput.value;
  const comment = newCommentText.value.trim();

  if (!comment) return;

  try {
    const response = await fetch('/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task_id: taskId, comment })
    });

    const data = await response.json();

    if (response.ok) {
      newCommentText.value = '';
      loadComments(taskId); // Refresh comments lists
    } else {
      alert(data.error || 'Failed to submit comment.');
    }
  } catch (err) {
    console.error('Submit comment error:', err);
    alert('An error occurred. Please try again.');
  }
}

/**
 * Socket.io connections for real-time notifications on the Project board page
 */
function initSocketIO() {
  if (typeof io !== 'undefined') {
    const socket = io();

    socket.on('notification', (data) => {
      console.log('Real-time notification:', data);

      // Trigger user-facing floating toast notice
      showToast(data.message, data.type);

      // If the event relates to this active project, refresh tasks automatically
      if (parseInt(data.projectId) === parseInt(currentProjectId)) {
        loadTasks();
        
        // Also refresh comment feed in real-time if comment modal is currently active for this task
        if (commentsModal.style.display === 'flex' && parseInt(commentTaskIdInput.value) === parseInt(data.taskId)) {
          loadComments(data.taskId);
        }
      }
    });
  }
}

/**
 * Show floating toast message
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

  // Auto-remove toast message
  setTimeout(() => {
    if (toast.parentNode) {
      toast.remove();
    }
  }, 5000);
}

/**
 * Helper to fetch initials from standard name string
 */
function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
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
