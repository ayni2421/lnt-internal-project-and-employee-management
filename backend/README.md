 # Backend - Internal Project and Employee Management API

## Overview

This backend service powers the internal project and employee management system. It provides authentication, role-based access, user and project management, task workflows, comments, notifications, logging, and dashboard analytics.

## Key Features

- JWT-based authentication and authorization
- Role-based access control for Admin, Manager, Employee, and Intern
- User registration, login, password reset, and password change
- Project CRUD with membership assignment and removal
- Task CRUD plus status updates and assignment management
- Comment creation and retrieval per task
- Notification creation, retrieval, marking as read, and deletion
- Activity logging and project log retrieval
- Dashboard metrics for users, completed tasks, and tasks per user
- API tested successfully with Postman and Thunder Client

## Project Structure

- `package.json` - Backend dependency and script definitions.
- `README.md` - Backend documentation and setup guide.
- `server.js` - App bootstrapper: loads `.env`, connects to MongoDB, and starts Express.
- `src/app.js` - Core Express app: middleware, CORS, routes, health check, error handling.
- `src/config/database.js` - MongoDB connection logic and fallback local URI.
- `src/constants/` - Shared constants and configuration placeholders.
- `src/controllers/authController.js` - Auth flows: register, login, change password, reset password.
- `src/controllers/userController.js` - User CRUD, reset password, and admin/manager user management.
- `src/controllers/projectController.js` - Project creation, update, delete, member assignment and lookup.
- `src/controllers/taskController.js` - Task creation, update, delete, assignment, status updates, and task retrieval.
- `src/controllers/commentController.js` - Comment creation and retrieval for task discussions.
- `src/controllers/notificationController.js` - Notification CRUD and read state updates.
- `src/controllers/dashboardController.js` - Role-based dashboard data and reporting endpoints.
- `src/controllers/logController.js` - Activity log creation and project log queries.
- `src/middleware/authMiddleware.js` - JWT verification and protected route guard.
- `src/middleware/roleMiddleware.js` - Role-based authorization checks for Admin, Manager, Employee, and Intern.
- `src/models/User.js` - User schema with roles, authentication fields, and activation flags.
- `src/models/Project.js` - Project schema and member relationships.
- `src/models/task.js` - Task schema with assignee, project link, and status tracking.
- `src/models/comment.js` - Comment schema for task comments.
- `src/models/notification.js` - Notification schema for user alerts.
- `src/models/Log.js` - Log schema for project and activity audit trails.
- `src/routes/authRoutes.js` - Authentication route definitions.
- `src/routes/userRoutes.js` - User management routes for admin, manager, employee, and intern.
- `src/routes/projectRoutes.js` - Project CRUD and membership endpoints.
- `src/routes/taskRoutes.js` - Task CRUD, status, assignment, and query routes.
- `src/routes/commentRoutes.js` - Task comment endpoints.
- `src/routes/notificationRoutes.js` - Notification endpoints.
- `src/routes/dashboardRoutes.js` - Dashboard and reporting endpoints.
- `src/routes/logRoutes.js` - Log creation and lookup endpoints.
- `src/routes/userStatusRoutes.js` - User activation toggle endpoint.
- `src/services/` - Reusable service modules and business logic helpers.
- `src/utils/` - Utility helpers used across the backend.
- `src/validations/` - Request validation helpers and schema checks.
- `src/jobs/` - Background job helpers or scheduled tasks for future extension.

## Technologies Used

- Node.js
- Express
- MongoDB
- Mongoose
- JSON Web Tokens (`jsonwebtoken`)
- Bcrypt hashing (`bcryptjs`)
- CORS (`cors`)
- Environment management (`dotenv`)
- Nodemon (development only)

## Installation

1. Clone the repository:
   ```bash
   git clone https:// https://github.com/lebawinettrading/lnt-internal-project-and-employee-management.git
   ```
2. Change into the backend directory:
   ```bash
   cd backend
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create a `.env` file in the `backend` folder with the following values:
   ```env
  MONGO_URI=mongodb://localhost:27017/lnt-db
  PORT=5000
  JWT_SECRET=your_secret_key
   ```
5. Start the backend server for development:
   ```bash
   npm run dev
   ```
   Or start normally:
   ```bash
   npm start
   ```

## Usage

- API base URL: `http://localhost:5000`
- Health check: `GET /api/health`

### Authentication & User Management

- `POST /api/auth/register` - Register a user (protected, manager/admin only)
- `POST /api/auth/login` - User login
- `GET /api/auth/users` - List auth-managed users (protected, admin only)
- `GET /api/auth/profile` - Get current user profile (protected)
- `POST /api/auth/change-password` - Change current password (protected)
- `POST /api/auth/reset-password` - Reset user password by email

### User CRUD / Management

- `GET /api/users/admin/users` - Get all users (admin only)
- `DELETE /api/users/admin/users/:id` - Delete a user (admin only)
- `GET /api/users/manager/users` - Get users (manager/admin)
- `POST /api/users/manager/users` - Create a user (manager/admin)
- `PUT /api/users/manager/users/:id` - Update a user (manager/admin)
- `POST /api/users/manager/users/:id/reset-password` - Reset password for a user (manager/admin)
- `GET /api/users/employee/users` - Get users for employee or higher
- `GET /api/users/intern/profile` - Intern profile access
- `GET /api/users` - Fallback list users (manager/admin)
- `POST /api/users` - Fallback create user (manager/admin)
- `PUT /api/users/:id` - Update user (manager/admin)
- `DELETE /api/users/:id` - Delete user (admin only)
- `POST /api/users/:id/reset-password` - Reset user password (manager/admin)
- `PATCH /api/users/:id/toggle-status` - Toggle user active status (admin only)

### Project Endpoints

- `POST /api/projects/` - Create a project (manager/admin)
- `GET /api/projects/` - Get all projects (manager/admin)
- `GET /api/projects/assigned` - Get current user assigned projects (protected)
- `GET /api/projects/:id` - Get project details (manager/admin)
- `PUT /api/projects/:id` - Update a project (manager/admin)
- `DELETE /api/projects/:id` - Delete a project (manager/admin)
- `POST /api/projects/:id/members` - Add a member to a project (manager/admin)
- `DELETE /api/projects/:id/members/:userId` - Remove a member from a project (manager/admin)

### Task Endpoints

- `POST /api/tasks/` - Create a task (manager/admin)
- `GET /api/tasks/` - Get tasks (protected, role-based filtering)
- `GET /api/tasks/project/:projectId` - Get tasks by project (protected)
- `GET /api/tasks/:id` - Get a single task by ID (protected)
- `PUT /api/tasks/:id` - Update a task (protected, role-aware)
- `PUT /api/tasks/:id/status` - Update task status (protected)
- `PUT /api/tasks/:id/assign` - Assign a task to a user (manager/admin)

### Comment Endpoints

- `POST /api/comments/:taskId` - Add a comment to a task (protected)
- `GET /api/comments/:taskId` - Get comments for a task (protected)

### Notification Endpoints

- `POST /api/notifications/` - Create a notification (protected)
- `GET /api/notifications/` - Get all notifications (protected)
- `GET /api/notifications/me` - Get current user notifications (protected)
- `GET /api/notifications/:id` - Get a single notification (protected)
- `PUT /api/notifications/:id/read` - Mark a notification as read (protected)
- `DELETE /api/notifications/:id` - Delete a notification (protected)

### Dashboard Endpoints

- `GET /api/dashboard/my-dashboard` - Role-based dashboard data (protected)
- `GET /api/dashboard/users/:id/tasks` - Get user task list (manager/admin)
- `GET /api/dashboard/users/:id/tasks/completed` - Get completed tasks for a user (manager/admin)
- `GET /api/dashboard/stats` - Get dashboard statistics (manager/admin)
- `GET /api/dashboard/tasks-per-user` - Get tasks per user report (manager/admin)

### Log Endpoints

- `POST /api/logs/` - Create a log entry (protected)
- `GET /api/logs/project/:projectId` - Get logs for a project (protected)

### Environment Variables

- `MONGO_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key used to sign JWT tokens
- `PORT` - HTTP port for the backend server

## Notes

- All backend API endpoints have been tested successfully in Postman and Thunder Client.
- The backend accepts CORS requests from `http://localhost:3000` and `http://localhost:5173`.
- If `MONGO_URI` is not provided, the code defaults to `mongodb://localhost:27017/lnt-db`.
