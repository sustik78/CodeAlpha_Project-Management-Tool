const bcrypt = require('bcryptjs');
const { dbQuery } = require('../models/db');

/**
 * Register a new user
 */
async function register(req, res) {
  const { name, email, password } = req.body;

  // Validate request fields
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields (name, email, password) are required.' });
  }

  // Basic email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  try {
    // Check if user already exists
    const existingUser = await dbQuery.get('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
    if (existingUser) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Insert user into database
    const result = await dbQuery.run(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
      [name.trim(), email.toLowerCase().trim(), hashedPassword]
    );

    // Establish session for the new user automatically
    const userSession = {
      id: result.id,
      name: name.trim(),
      email: email.toLowerCase().trim()
    };
    req.session.user = userSession;

    res.status(201).json({
      message: 'Registration successful!',
      user: userSession
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error during registration.' });
  }
}

/**
 * Log in an existing user
 */
async function login(req, res) {
  const { email, password } = req.body;

  // Validate fields
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    // Check if user exists
    const user = await dbQuery.get('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    // Save session
    const userSession = {
      id: user.id,
      name: user.name,
      email: user.email
    };
    req.session.user = userSession;

    res.status(200).json({
      message: 'Login successful!',
      user: userSession
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
}

/**
 * Log out user and destroy session
 */
function logout(req, res) {
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
        return res.status(500).json({ error: 'Could not log out. Please try again.' });
      }
      res.clearCookie('connect.sid'); // Clean session cookie name
      res.status(200).json({ message: 'Logout successful!' });
    });
  } else {
    res.status(200).json({ message: 'No active session found.' });
  }
}

/**
 * Check if session is active
 */
function checkSession(req, res) {
  if (req.session && req.session.user) {
    res.status(200).json({ loggedIn: true, user: req.session.user });
  } else {
    res.status(200).json({ loggedIn: false });
  }
}

/**
 * Get all registered users (for task assignments)
 */
async function getUsers(req, res) {
  try {
    const users = await dbQuery.all('SELECT id, name, email FROM users ORDER BY name ASC');
    res.status(200).json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error fetching users list.' });
  }
}

module.exports = {
  register,
  login,
  logout,
  checkSession,
  getUsers
};
