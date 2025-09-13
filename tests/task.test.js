const request = require('supertest');
const { connectTestDB, disconnectTestDB } = require('../config/testDatabase');
const app = require('../server');
const { User, Task } = require('../models');

let server;

describe('Task Endpoints', () => {
    let authToken;
    let userId;
    let assignedUserId;
    let assignedUserToken;

    beforeAll(async () => {
        await connectTestDB();
        server = app.listen(0);
    });

    beforeEach(async () => {
        await User.destroy({ where: {} });
        await Task.destroy({ where: {} });

        const userData1 = {
            name: 'John Doe',
            email: 'john@example.com',
            password: 'Password123'
        };

        const userData2 = {
            name: 'Jane Smith',
            email: 'jane@example.com',
            password: 'Password123'
        };

        const registerResponse1 = await request(app)
            .post('/api/auth/register')
            .send(userData1);

        const registerResponse2 = await request(app)
            .post('/api/auth/register')
            .send(userData2);

        authToken = registerResponse1.body.token;
        userId = registerResponse1.body.user.id;
        assignedUserId = registerResponse2.body.user.id;
        assignedUserToken = registerResponse2.body.token;
    });

    afterAll(async () => {
        await User.destroy({ where: {} });
        await Task.destroy({ where: {} });
        await new Promise(resolve => server.close(resolve));
        await disconnectTestDB();
    });

    describe('POST /api/tasks', () => {
        it('should create a new task successfully', async () => {
            const taskData = {
                title: 'Complete project documentation',
                description: 'Write comprehensive documentation for the new API endpoints',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                assignedTo: assignedUserId,
                priority: 'high'
            };

            const response = await request(app)
                .post('/api/tasks')
                .set('Authorization', `Bearer ${authToken}`)
                .send(taskData)
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Task created successfully');
            expect(response.body.task).toMatchObject({
                title: taskData.title,
                description: taskData.description,
                status: 'pending',
                priority: taskData.priority
            });
        });

        it('should return error for missing required fields', async () => {
            const taskData = {
                title: 'Complete project documentation'
            };

            const response = await request(app)
                .post('/api/tasks')
                .set('Authorization', `Bearer ${authToken}`)
                .send(taskData)
                .expect(400);

            expect(response.body.success).toBe(false);
        });

        it('should return error for invalid assigned user', async () => {
            const taskData = {
                title: 'Complete project documentation',
                description: 'Write comprehensive documentation',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                assignedTo: 99999 // Non-existent user
            };

            const response = await request(app)
                .post('/api/tasks')
                .set('Authorization', `Bearer ${authToken}`)
                .send(taskData)
                .expect(404);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('Assigned user not found');
        });
    });

    describe('GET /api/tasks', () => {
        beforeEach(async () => {
            const tasks = [
                {
                    title: 'Task 1',
                    description: 'Description 1',
                    dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
                    assignedTo: assignedUserId,
                    createdBy: userId,
                    status: 'pending',
                    priority: 'high'
                },
                {
                    title: 'Task 2',
                    description: 'Description 2',
                    dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
                    assignedTo: assignedUserId,
                    createdBy: userId,
                    status: 'in-progress',
                    priority: 'medium'
                },
                {
                    title: 'Task 3',
                    description: 'Description 3',
                    dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
                    assignedTo: assignedUserId,
                    createdBy: userId,
                    status: 'completed',
                    priority: 'low'
                }
            ];

            await Task.bulkCreate(tasks);
        });

        it('should get all tasks with pagination', async () => {
            const response = await request(app)
                .get('/api/tasks')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.tasks).toHaveLength(3);
            expect(response.body.total).toBe(3);
        });

        it('should filter tasks by status', async () => {
            const response = await request(app)
                .get('/api/tasks?status=completed')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.tasks).toHaveLength(1);
            expect(response.body.tasks[0].status).toBe('completed');
        });

        it('should filter tasks by priority', async () => {
            const response = await request(app)
                .get('/api/tasks?priority=high')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.tasks).toHaveLength(1);
            expect(response.body.tasks[0].priority).toBe('high');
        });

        it('should search tasks by title', async () => {
            const response = await request(app)
                .get('/api/tasks?search=Task 1')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.tasks).toHaveLength(1);
            expect(response.body.tasks[0].title).toBe('Task 1');
        });
    });

    describe('GET /api/tasks/:id', () => {
        let taskId;

        beforeEach(async () => {
            const task = await Task.create({
                title: 'Test Task',
                description: 'Test Description',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                assignedTo: assignedUserId,
                createdBy: userId
            });
            taskId = task.id;
        });

        it('should get single task by ID', async () => {
            const response = await request(app)
                .get(`/api/tasks/${taskId}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.task.title).toBe('Test Task');
        });

        it('should return error for non-existent task', async () => {
            const response = await request(app)
                .get(`/api/tasks/99999`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(404);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('Task not found');
        });
    });

    describe('PUT /api/tasks/:id', () => {
        let taskId;

        beforeEach(async () => {
            const task = await Task.create({
                title: 'Test Task',
                description: 'Test Description',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                assignedTo: assignedUserId,
                createdBy: userId
            });
            taskId = task.id;
        });

        it('should update task successfully', async () => {
            const updateData = {
                title: 'Updated Task Title',
                description: 'Updated Description',
                priority: 'high'
            };

            const response = await request(app)
                .put(`/api/tasks/${taskId}`)
                .set('Authorization', `Bearer ${authToken}`)
                .send(updateData)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Task updated successfully');
            expect(response.body.task.title).toBe(updateData.title);
        });
    });

    describe('DELETE /api/tasks/:id', () => {
        let taskId;

        beforeEach(async () => {
            const task = await Task.create({
                title: 'Test Task',
                description: 'Test Description',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                assignedTo: assignedUserId,
                createdBy: userId
            });
            taskId = task.id;
        });

        it('should delete task successfully', async () => {
            const response = await request(app)
                .delete(`/api/tasks/${taskId}`)
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Task deleted successfully');
        });
    });

    describe('PATCH /api/tasks/:id/complete', () => {
        let taskId;

        beforeEach(async () => {
            const task = await Task.create({
                title: 'Test Task',
                description: 'Test Description',
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                assignedTo: assignedUserId,
                createdBy: userId,
                status: 'in-progress'
            });
            taskId = task.id;
        });

        it('should mark task as completed', async () => {
            const response = await request(app)
                .patch(`/api/tasks/${taskId}/complete`)
                .set('Authorization', `Bearer ${assignedUserToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Task marked as completed');
            expect(response.body.task.status).toBe('completed');
        });
    });
});
