const logger = require('../utils/logger');

const loggerMiddleware = (req, res, next) => {
    const start = Date.now();
    
    // Log request
    logger.info(`${req.method} ${req.originalUrl} - IP: ${req.ip} - User-Agent: ${req.get('User-Agent')}`);
    
    // Log response when finished
    res.on('finish', () => {
        const duration = Date.now() - start;
        logger.info(`${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`);
    });

    next();
};

module.exports = loggerMiddleware;
