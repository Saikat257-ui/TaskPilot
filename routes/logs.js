const express = require('express');
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/admin');

const {
    getActivityLogs,
    getMyActivity
} = require('../controllers/activityLogController');

const router = express.Router();

// Routes
router.get('/', auth, isAdmin, getActivityLogs);
router.get('/my-activity', auth, getMyActivity);

module.exports = router;
