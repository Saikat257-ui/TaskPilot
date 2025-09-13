const request = require('supertest');
const { connectTestDB, disconnectTestDB } = require('../config/testDatabase');
const app = require('../server');
const { User } = require('../models');

let server;

describe('Authentication Endpoints', () => {
    beforeAll(async () => {
        await connectTestDB();
        server = app.listen(0);
    });

    beforeEach(async () => {
        await User.destroy({ where: {} });
    });

    afterAll(async () => {
        await User.destroy({ where: {} });
        await new Promise(resolve => server.close(resolve));
        await disconnectTestDB();
    });

    describe('POST /api/auth/register', () => {
        it('should register a new user successfully', async () => {
            const userData = {
                name: 'John Doe',
                email: 'john@example.com',
                password: 'Password123'
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(userData)
                .expect(201);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('User registered successfully');
            expect(response.body.token).toBeDefined();
            expect(response.body.user).toMatchObject({
                name: userData.name,
                email: userData.email,
                role: 'user'
            });
        });

        it('should return error for invalid email', async () => {
            const userData = {
                name: 'John Doe',
                email: 'invalid-email',
                password: 'Password123'
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(userData)
                .expect(400);

            expect(response.body.success).toBe(false);
        });

        it('should return error for weak password', async () => {
            const userData = {
                name: 'John Doe',
                email: 'john@example.com',
                password: '123'
            };

            const response = await request(app)
                .post('/api/auth/register')
                .send(userData)
                .expect(400);

            expect(response.body.success).toBe(false);
        });

        it('should return error when user already exists', async () => {
            const userData = {
                name: 'John Doe',
                email: 'john@example.com',
                password: 'Password123'
            };

            await request(app)
                .post('/api/auth/register')
                .send(userData)
                .expect(201);

            const response = await request(app)
                .post('/api/auth/register')
                .send(userData)
                .expect(400);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toContain('already exists');
        });
    });

    describe('POST /api/auth/login', () => {
        beforeEach(async () => {
            const userData = {
                name: 'John Doe',
                email: 'john@example.com',
                password: 'Password123'
            };

            await request(app)
                .post('/api/auth/register')
                .send(userData);
        });

        it('should login user successfully with valid credentials', async () => {
            const loginData = {
                email: 'john@example.com',
                password: 'Password123'
            };

            const response = await request(app)
                .post('/api/auth/login')
                .send(loginData)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Login successful');
            expect(response.body.token).toBeDefined();
            expect(response.body.user).toMatchObject({
                name: 'John Doe',
                email: 'john@example.com',
                role: 'user'
            });
        });

        it('should return error for invalid email', async () => {
            const loginData = {
                email: 'nonexistent@example.com',
                password: 'Password123'
            };

            const response = await request(app)
                .post('/api/auth/login')
                .send(loginData)
                .expect(401);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('Invalid credentials');
        });

        it('should return error for invalid password', async () => {
            const loginData = {
                email: 'john@example.com',
                password: 'WrongPassword'
            };

            const response = await request(app)
                .post('/api/auth/login')
                .send(loginData)
                .expect(401);

            expect(response.body.success).toBe(false);
            expect(response.body.message).toBe('Invalid credentials');
        });
    });

    describe('GET /api/auth/me', () => {
        let authToken;

        beforeEach(async () => {
            const userData = {
                name: 'John Doe',
                email: 'john@example.com',
                password: 'Password123'
            };

            const registerResponse = await request(app)
                .post('/api/auth/register')
                .send(userData);

            authToken = registerResponse.body.token;
        });

        it('should return current user data with valid token', async () => {
            const response = await request(app)
                .get('/api/auth/me')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.success).toBe(true);
            expect(response.body.user).toMatchObject({
                name: 'John Doe',
                email: 'john@example.com',
                role: 'user'
            });
        });

        it('should return error without token', async () => {
            const response = await request(app)
                .get('/api/auth/me')
                .expect(401);

            expect(response.body.success).toBe(false);
        });

        it('should return error with invalid token', async () => {
            const response = await request(app)
                .get('/api/auth/me')
                .set('Authorization', 'Bearer invalid-token')
                .expect(401);

            expect(response.body.success).toBe(false);
        });
    });
});
