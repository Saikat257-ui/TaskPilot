const express = require('express');
const auth = require('../middleware/auth');

const {
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
} = require('../controllers/notificationController');

const router = express.Router();

// Routes
router.get('/', auth, getNotifications);
router.patch('/mark-all-read', auth, markAllAsRead);
router.patch('/:id/read', auth, markAsRead);
router.delete('/:id', auth, deleteNotification);

module.exports = router;
