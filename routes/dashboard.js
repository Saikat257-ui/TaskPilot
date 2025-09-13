const express = require('express');
const auth = require('../middleware/auth');

const {
    getDashboardStats,
    getWeeklyTrends,
    getTaskAnalytics
} = require('../controllers/dashboardController');

const router = express.Router();

// Routes
router.get('/stats', auth, getDashboardStats);
router.get('/trends', auth, getWeeklyTrends);
router.get('/analytics', auth, getTaskAnalytics);

module.exports = router;
