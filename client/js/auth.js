/**
 * Client-Side Authentication Handling (Login / Registration / Session check)
 */

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const alertDiv = document.getElementById('alert');

  // Utility to display alert message
  function showAlert(message, isSuccess = false) {
    if (!alertDiv) return;
    alertDiv.textContent = message;
    alertDiv.className = isSuccess ? 'alert alert-success' : 'alert alert-danger';
    alertDiv.style.display = 'block';
    
    // Auto-scroll to alert
    alertDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Handle Login Form Submission
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      if (!email || !password) {
        showAlert('Please enter both email and password.');
        return;
      }

      try {
        const response = await fetch('/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
          showAlert(data.message || 'Login successful! Redirecting...', true);
          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 1000);
        } else {
          showAlert(data.error || 'Invalid credentials.');
        }
      } catch (err) {
        console.error('Error logging in:', err);
        showAlert('An error occurred. Please try again later.');
      }
    });
  }

  // Handle Registration Form Submission
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      if (!name || !email || !password) {
        showAlert('Please fill out all fields.');
        return;
      }

      if (password.length < 6) {
        showAlert('Password must be at least 6 characters long.');
        return;
      }

      try {
        const response = await fetch('/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
          showAlert('Registration successful! Redirecting to dashboard...', true);
          setTimeout(() => {
            window.location.href = 'dashboard.html';
          }, 1200);
        } else {
          showAlert(data.error || 'Registration failed.');
        }
      } catch (err) {
        console.error('Error registering:', err);
        showAlert('An error occurred. Please try again later.');
      }
    });
  }
});

/**
 * Log out from session and redirect to login
 */
async function logoutUser() {
  try {
    const response = await fetch('/logout', { method: 'POST' });
    if (response.ok) {
      window.location.href = 'login.html';
    } else {
      alert('Could not log out. Please try again.');
    }
  } catch (err) {
    console.error('Error logging out:', err);
    alert('Network error occurred.');
  }
}
