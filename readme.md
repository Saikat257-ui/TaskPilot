# Task Management API

A backend service for a task management application.

## Overview

This project is a backend service that provides APIs for managing users, tasks, notifications, and more. It is built with Node.js and Express.js.

## Features

- User authentication (register, login)
- User profile management
- Task management (create, read, update, delete)
- Notifications
- Activity logging
- Dashboard with stats, trends, and analytics

## API Endpoints

All endpoints are prefixed with `/api`.

### Authentication

- `POST /auth/register`: Register a new user.
- `POST /auth/login`: Login a user.
- `GET /auth/me`: Get the current user's profile.

### Users

- `GET /users`: Get all users (Admin only).
- `PUT /users/update-profile`: Update the current user's profile.
- `POST /users/upload-avatar`: Upload a user avatar.
- `GET /users/my-tasks`: Get all tasks assigned to the current user.

### Tasks

- `POST /tasks`: Create a new task.
- `GET /tasks`: Get all tasks.
- `GET /tasks/:id`: Get a task by its ID.
- `PUT /tasks/:id`: Update a task.
- `DELETE /tasks/:id`: Delete a task.
- `PATCH /tasks/:id/complete`: Mark a task as complete.
- `PATCH /tasks/:id/in-progress`: Mark a task as in-progress.

### Notifications

- `GET /notifications`: Get all notifications for the current user.
- `PATCH /notifications/mark-all-read`: Mark all notifications as read.
- `PATCH /notifications/:id/read`: Mark a notification as read.
- `DELETE /notifications/:id`: Delete a notification.

### Dashboard

- `GET /dashboard/stats`: Get dashboard statistics.
- `GET /dashboard/trends`: Get weekly trends.
- `GET /dashboard/analytics`: Get task analytics.

### Logs

- `GET /logs`: Get all activity logs (Admin only).
- `GET /logs/my-activity`: Get the current user's activity.

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/your-repo-name.git
   ```
2. Install the dependencies:
   ```bash
   npm install
   ```

### Running the application

```bash
npm start
```

### Running tests

```bash
npm test
```
**Note:** Always set the `NODE_ENV` environment variable to `test` when running tests. This will ensure that the tests are run against the test database, rather than the production database.

### Database Migrations

To run database migrations, you will need to have the database configured in the `config/database.js` file.

```bash
npm run migrate
```