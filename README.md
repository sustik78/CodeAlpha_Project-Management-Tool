# CodeAlpha Project Management Tool

A beginner-friendly, full-stack collaborative project management web application inspired by Trello and Asana. Designed with clean MVC-like architecture, responsive design, secure authentication, and real-time Socket.io updates.

This project is built using a pure, beginner-friendly technology stack—without complex frontend frameworks or CSS utility tools—making it suitable for college internships and code reviews.

---

## 🌟 Features

1. **User Registration & Login**: Custom secure credentials system hashing passwords via `bcryptjs` and tracking active user sessions using `express-session`.
2. **Interactive Stats Dashboard**: Instantly view metrics for *Total Projects*, *Total Tasks*, *Tasks Completed*, and *Pending Tasks*, followed by a clean grid display of active projects.
3. **Project Management (CRUD)**: Create new projects, edit names/descriptions, or delete projects with cascading task cleanups.
4. **Kanban Project Board**: Inside every project, tasks are displayed under three cards columns: `To Do`, `In Progress`, and `Completed`.
5. **Interactive Task Operations**:
   - Add new tasks, edit fields, or delete tasks.
   - Assign tasks to any registered teammate using a dynamic dropdown.
   - Quick-change status using inline card dropdown selectors.
6. **Task Discussion Comments**: Users can write non-editable comment updates inside tasks.
7. **Real-time Live Toast Notifications**: Powered by `Socket.io`, users receive instant popups at the bottom-right of the screen whenever tasks are assigned or comments are added.
8. **Preloaded Sample Data**: Automatically seeds **3 demo users, 3 projects, 10 tasks, and 10 comments** upon initial startup.

---

## 📂 Folder Structure

```
CodeAlpha_Project-Management-Tool/
├── client/
│   ├── index.html         (Landing and session checking redirect)
│   ├── login.html         (Secure user Login page)
│   ├── register.html      (Teammate registration page)
│   ├── dashboard.html     (Core statistics and project lists)
│   ├── project.html       (Kanban board, tasks, comments modals)
│   ├── css/
│   │   └── style.css      (Harmonious custom blue styling sheet)
│   └── js/
│       ├── auth.js        (Login / Registration logic)
│       ├── dashboard.js   (Stats loader, project creation modals)
│       └── project.js     (Kanban columns rendering, tasks, comments, Socket)
├── server/
│   ├── app.js             (App configuration, static mapping, Socket.io server)
│   ├── routes/
│   │   ├── auth.js        (Credential routes)
│   │   ├── projects.js    (Project endpoints)
│   │   ├── tasks.js       (Task endpoints)
│   │   └── comments.js    (Comment endpoints)
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── projectController.js
│   │   ├── taskController.js
│   │   └── commentController.js
│   ├── middleware/
│   │   └── auth.js        (Session status protection check)
│   ├── models/
│   │   └── db.js          (SQLite initialization, schemas, and seeding scripts)
│   └── database/
│       └── database.sqlite (Created on first run)
├── package.json
└── README.md
```

---

## 💻 Tech Stack

- **Frontend**: Plain HTML5, Custom Vanilla CSS3, Vanilla ES6 JavaScript (built-in browser Fetch APIs).
- **Backend**: Node.js, Express.js.
- **Database**: SQLite (`sqlite3` driver).
- **Authentication**: `express-session` (sessions-cookies integration).
- **Security**: `bcryptjs` for security hashing.
- **Real-Time Communication**: `socket.io` (real-time notification triggers).

---

## 🚀 Installation & How to Run

Follow these simple steps to install dependencies and run the application locally.

### Prerequisites

Ensure you have [Node.js](https://nodejs.org/) installed (v14.0.0 or higher recommended).

### 1. Clone or Extract the Project
Ensure you are inside the project's root folder:
```bash
cd CodeAlpha_Project-Management-Tool
```

### 2. Install NPM Packages
Install express, socket.io, sqlite3, bcryptjs, and express-session:
```bash
npm install
```

### 3. Start the Server
Run the startup script:
```bash
npm start
```

Once started, the terminal will log the connection and preloading logs:
```
Connected to SQLite database at: ...\server\database\database.sqlite
Database tables verified/created successfully.
No existing users. Preloading sample data...
Preloaded 3 demo users.
Preloaded 3 sample projects.
Preloaded 10 sample tasks.
Preloaded 10 sample comments.
Database preloaded successfully.
=====================================================
CodeAlpha Project Management Tool Server is running.
Access the application at: http://localhost:3000
=====================================================
```

### 4. Open in Browser
Open your browser and navigate to:
**[http://localhost:3000](http://localhost:3000)**

---

## 🔐 Preloaded Demo Credentials

To test the system immediately without registering new accounts, use these preloaded logins:

| Name | Email Address | Password |
|---|---|---|
| Alice Smith | `alice@example.com` | `password123` |
| Bob Jones | `bob@example.com` | `password123` |
| Charlie Brown | `charlie@example.com` | `password123` |

---

## 📡 API Routes Reference

### Authentication
- `POST /register` - Registers a new user and sets up the active session.
- `POST /login` - Sign in validation.
- `POST /logout` - Terminates session, clears cookies.
- `GET /session` - Checks active login session object.
- `GET /users` - Lists names and emails of all registered teammates (for assignment dropdown).

### Projects
- `GET /projects` - Retrieves all projects.
- `GET /projects/:id` - Detailed project parameters.
- `GET /projects/stats/summary` - Aggregates task counters for dashboard.
- `POST /projects` - Creates a project.
- `PUT /projects/:id` - Modifies name/description.
- `DELETE /projects/:id` - Deletes project (removes tasks/comments in cascade).

### Tasks
- `GET /tasks/:projectId` - Fetches board tasks.
- `POST /tasks` - Registers task (sends `TASK_ASSIGNED` Socket trigger).
- `PUT /tasks/:id` - Edit parameters (title, description, assignee, status, due date).
- `DELETE /tasks/:id` - Deletes task.

### Comments
- `GET /comments/:taskId` - Chronological feed discussion.
- `POST /comments` - Creates comment (sends `COMMENT_ADDED` Socket trigger).

---

## 🖼️ Application Screenshots

### 1. Secure Authentication Login
The welcome/login screen where users can authenticate using secure hashed credentials.
![Secure Login](screenshots/login.png)

### 2. Interactive Projects Dashboard
Displays total projects, pending/completed tasks counters, and a responsive grid layout of current active projects.
![Projects Dashboard](screenshots/dashboard.png)

### 3. Kanban Project Board
Inside a project, tasks are displayed and organized visually into Kanban status columns: *To Do*, *In Progress*, and *Completed*.
![Kanban Project Board](screenshots/kanban.png)

### 4. Task Discussion and Comments
Teammates can discuss tasks dynamically by adding non-editable chronological comment updates.
![Task Discussion Comments](screenshots/comments.png)

---

## 🔮 Future Improvements
1. **Interactive Drag-and-Drop Kanban Board**: Add visual HTML5 drag-and-drop to slide task cards across columns.
2. **Task Categorization Labels**: Add colorful tags or tags filters (Bug, Feature, Chore).
3. **Advanced Profile System**: Allow users to upload avatars.
