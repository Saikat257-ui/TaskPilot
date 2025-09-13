const { Notification } = require('../models');

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;
        const offset = (page - 1) * limit;

        const where = { userId: req.user.id };

        if (req.query.isRead !== undefined) {
            where.read = req.query.isRead === 'true';
        }

        const { rows: notifications, count: total } = await Notification.findAndCountAll({
            where,
            limit,
            offset,
            order: [['createdAt', 'DESC']]
        });

        const unreadCount = await Notification.count({ where: { userId: req.user.id, read: false } });

        res.json({
            success: true,
            count: notifications.length,
            total,
            unreadCount,
            pagination: {
                page,
                limit,
                pages: Math.ceil(total / limit)
            },
            notifications
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Mark notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res, next) => {
    try {
        const notification = await Notification.findOne({ where: { id: req.params.id, userId: req.user.id } });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found',
                code: 404
            });
        }

        notification.read = true;
        await notification.save();

        res.json({
            success: true,
            message: 'Notification marked as read',
            notification
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Mark all notifications as read
// @route   PATCH /api/notifications/mark-all-read
// @access  Private
const markAllAsRead = async (req, res, next) => {
    try {
        const [affectedRows] = await Notification.update({ read: true }, { where: { userId: req.user.id, read: false } });

        res.json({
            success: true,
            message: `${affectedRows} notifications marked as read`,
            modifiedCount: affectedRows
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
const deleteNotification = async (req, res, next) => {
    try {
        const deletedRows = await Notification.destroy({ where: { id: req.params.id, userId: req.user.id } });

        if (deletedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found',
                code: 404
            });
        }

        res.json({
            success: true,
            message: 'Notification deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
};
