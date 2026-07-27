const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

// Define database directory and file path
const dbDir = path.join(__dirname, '..', 'database');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, 'database.sqlite');

// Connect to SQLite database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite database:', err.message);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON;', (err) => {
      if (err) console.error('Error enabling foreign keys:', err);
    });
  }
});

// Helper functions wrapping sqlite3 callbacks in Promises for clean async/await code
const dbQuery = {
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  },
  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },
  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }
};

// Initialize database tables and seed sample data
async function initDatabase() {
  try {
    // 1. Create Users Table
    await dbQuery.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
      )
    `);

    // 2. Create Projects Table
    await dbQuery.run(`
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3. Create Tasks Table
    await dbQuery.run(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        assigned_user INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        status TEXT CHECK(status IN ('To Do', 'In Progress', 'Completed')) DEFAULT 'To Do',
        due_date TEXT,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (assigned_user) REFERENCES users(id) ON DELETE SET NULL
      )
    `);

    // 4. Create Comments Table
    await dbQuery.run(`
      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        comment TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    console.log('Database tables verified/created successfully.');

    // Seed Sample Data if users table is empty
    const userCount = await dbQuery.get('SELECT COUNT(*) as count FROM users');
    if (userCount.count === 0) {
      console.log('No existing users. Preloading sample data...');

      // Seed 3 Demo Users
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('password123', salt);

      const user1 = await dbQuery.run(
        'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
        ['Alice Smith', 'alice@example.com', hashedPassword]
      );
      const user2 = await dbQuery.run(
        'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
        ['Bob Jones', 'bob@example.com', hashedPassword]
      );
      const user3 = await dbQuery.run(
        'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
        ['Charlie Brown', 'charlie@example.com', hashedPassword]
      );

      console.log('Preloaded 3 demo users.');

      // Seed 3 Sample Projects
      const proj1 = await dbQuery.run(
        'INSERT INTO projects (name, description) VALUES (?, ?)',
        ['Website Redesign', 'Revamp the main landing page and client dashboard for a modern experience.']
      );
      const proj2 = await dbQuery.run(
        'INSERT INTO projects (name, description) VALUES (?, ?)',
        ['Mobile App Development', 'Build an iOS and Android prototype app containing the core task functionality.']
      );
      const proj3 = await dbQuery.run(
        'INSERT INTO projects (name, description) VALUES (?, ?)',
        ['Marketing Campaign Q3', 'Plan and execute the product launch campaign across newsletter and social media.']
      );

      console.log('Preloaded 3 sample projects.');

      // Seed 10 Sample Tasks
      // Project 1 Tasks
      const t1 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj1.id, user1.id, 'Design logo and assets', 'Create responsive vector assets and brand guidelines.', 'Completed', '2026-08-05']
      );
      const t2 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj1.id, user2.id, 'Create landing page HTML', 'Draft structural semantic HTML layout based on final mocks.', 'In Progress', '2026-08-10']
      );
      const t3 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj1.id, user3.id, 'Setup CSS and dark theme', 'Establish CSS variables and system-wide custom theme tokens.', 'To Do', '2026-08-12']
      );
      const t4 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj1.id, user1.id, 'Integrate custom client-side router', 'Develop a lightweight vanilla JS history router.', 'To Do', '2026-08-18']
      );

      // Project 2 Tasks
      const t5 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj2.id, user2.id, 'Setup React Native/Flutter codebase', 'Configure initial scaffold and target platforms.', 'Completed', '2026-08-01']
      );
      const t6 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj2.id, user3.id, 'Build authentication pages', 'Implement forms and validation patterns for login/register UI.', 'In Progress', '2026-08-15']
      );
      const t7 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj2.id, user1.id, 'Integrate push notifications', 'Wire up FCM integration for simple status updates notifications.', 'To Do', '2026-08-22']
      );

      // Project 3 Tasks
      const t8 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj3.id, user3.id, 'Draft newsletter & social posts', 'Write content copies for email list and Twitter campaigns.', 'Completed', '2026-07-31']
      );
      const t9 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj3.id, user1.id, 'Design email headers and images', 'Create custom visual email illustrations for launch post.', 'In Progress', '2026-08-08']
      );
      const t10 = await dbQuery.run(
        'INSERT INTO tasks (project_id, assigned_user, title, description, status, due_date) VALUES (?, ?, ?, ?, ?, ?)',
        [proj3.id, user2.id, 'Setup Mailchimp API integration', 'Build newsletter signup integration script on backend.', 'To Do', '2026-08-14']
      );

      console.log('Preloaded 10 sample tasks.');

      // Seed 10 Sample Comments
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t1.id, user1.id, 'Vector assets uploaded to the shared folder. Please check them out.']
      );
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t1.id, user2.id, 'Fantastic job Alice! These assets are perfect. I will import them now.']
      );
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t2.id, user2.id, 'Grid layout structures are now coded. Working on dashboard alignment.']
      );
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t2.id, user1.id, 'Great, let me know if you run into any responsiveness issues.']
      );
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t5.id, user2.id, 'Scaffold setup is complete. Tested on iOS emulator, compiles fine.']
      );
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t6.id, user3.id, 'Currently stuck configuring the redirect paths from JWT response.']
      );
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t6.id, user1.id, 'Hey Charlie, we can hop on a call tomorrow morning to debug.']
      );
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t8.id, user3.id, 'Copysheet has been emailed to stakeholders. Waiting for approval.']
      );
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t9.id, user1.id, 'Hero image graphics are designed. Drafting secondary banners now.']
      );
      await dbQuery.run(
        'INSERT INTO comments (task_id, user_id, comment) VALUES (?, ?, ?)',
        [t10.id, user2.id, 'Integration logic written, waiting on marketing to supply credentials.']
      );

      console.log('Preloaded 10 sample comments.');
      console.log('Database preloaded successfully.');
    }
  } catch (error) {
    console.error('Error during database initialization:', error);
  }
}

// Initialize tables on startup
initDatabase();

module.exports = {
  db,
  dbQuery
};
