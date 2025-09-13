const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const swaggerUi = require('swagger-ui-express');

const config = require('./config/config');
const logger = require('./utils/logger');
const loggerMiddleware = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');
const swaggerSpec = require('./swagger/swagger');
const rateLimiter = require('./middleware/rateLimiter');

// Routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const taskRoutes = require('./routes/tasks');
const dashboardRoutes = require('./routes/dashboard');
const notificationRoutes = require('./routes/notifications');
const logRoutes = require('./routes/logs');

const app = express();

// Trust proxy for rate limiting in cloud environments
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
    origin: process.env.FRONTEND_URL || '*',
    credentials: true
}));

// Rate limiting
app.use(rateLimiter.general);

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use(loggerMiddleware);

// Health check endpoint
app.get('/api/health', (req, res) => {
    const uptime = process.uptime();
    const timestamp = new Date().toISOString();
    
    res.json({
        success: true,
        message: 'Server is healthy',
        uptime: `${Math.floor(uptime / 60)} minutes ${Math.floor(uptime % 60)} seconds`,
        timestamp,
        environment: process.env.NODE_ENV || 'development'
    });
});

// API Documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/logs', logRoutes);

// Default route
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'Task Management API',
        version: '1.0.0',
        documentation: '/api/docs'
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
        code: 404
    });
});

// Global error handler
app.use(errorHandler);

// Export the app without starting the server
module.exports = app;

// Start the server only if this file is run directly
if (require.main === module) {
    const PORT = config.port || 3000;
    const { connectDB, sequelize } = require('./config/database');
    require('./models');

    // Connect to database
    connectDB().then(() => {
        app.listen(PORT, '0.0.0.0', () => {
            logger.info(`Server running on port ${PORT}`);
            console.log(`Server running on port ${PORT}`);
            console.log(`API Documentation: http://localhost:${PORT}/api/docs`);
        });
    }).catch(err => {
        logger.error('Failed to connect to PostgreSQL', err);
        process.exit(1);
    });
}
