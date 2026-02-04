# Build a Todo API

## Overview
Build a RESTful Todo API service that allows users to manage their tasks with full CRUD operations, authentication, and real-time updates.

## Requirements
- User registration and login with JWT authentication
- Create, read, update, and delete todo items
- Mark todos as complete/incomplete
- Filter todos by status (all, active, completed)
- Search todos by title
- Due date support with overdue detection
- Priority levels (low, medium, high, urgent)
- Tags/labels for categorization

## Data Model

### User
- id (UUID)
- email (unique)
- password (hashed)
- name
- created_at

### Todo
- id (UUID)
- user_id (foreign key)
- title
- description (optional)
- completed (boolean)
- priority (enum)
- due_date (optional)
- tags (array)
- created_at
- updated_at

## API Endpoints

### Auth
- POST /auth/register — Create new account
- POST /auth/login — Get JWT token
- GET /auth/me — Get current user

### Todos
- GET /todos — List todos (with filters, pagination)
- POST /todos — Create todo
- GET /todos/:id — Get single todo
- PUT /todos/:id — Update todo
- DELETE /todos/:id — Delete todo
- PATCH /todos/:id/toggle — Toggle completion

## Features
- Rate limiting (100 req/min per user)
- Input validation with clear error messages
- Pagination with cursor-based navigation
- WebSocket endpoint for real-time todo updates
- Soft delete with trash/restore functionality
