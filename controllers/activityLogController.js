const { ActivityLog, User } = require('../models');
const { Op } = require('sequelize');

// @desc    Get activity logs (Admin only)
// @route   GET /api/logs
// @access  Private/Admin
const getActivityLogs = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 50;
        const offset = (page - 1) * limit;

        const where = {};

        if (req.query.userId) {
            where.userId = req.query.userId;
        }

        if (req.query.action) {
            where.action = req.query.action;
        }

        if (req.query.resourceType) {
            where.resourceType = req.query.resourceType;
        }

        if (req.query.startDate || req.query.endDate) {
            where.createdAt = {};
            if (req.query.startDate) {
                where.createdAt[Op.gte] = new Date(req.query.startDate);
            }
            if (req.query.endDate) {
                where.createdAt[Op.lte] = new Date(req.query.endDate);
            }
        }

        const { rows: logs, count: total } = await ActivityLog.findAndCountAll({
            where,
            include: [{ model: User, attributes: ['name', 'email'] }],
            limit,
            offset,
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            count: logs.length,
            total,
            pagination: {
                page,
                limit,
                pages: Math.ceil(total / limit)
            },
            logs
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get user's activity logs
// @route   GET /api/logs/my-activity
// @access  Private
const getMyActivity = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;
        const offset = (page - 1) * limit;

        const where = { userId: req.user.id };

        if (req.query.action) {
            where.action = req.query.action;
        }

        if (req.query.resourceType) {
            where.resourceType = req.query.resourceType;
        }

        const { rows: logs, count: total } = await ActivityLog.findAndCountAll({
            where,
            limit,
            offset,
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            count: logs.length,
            total,
            pagination: {
                page,
                limit,
                pages: Math.ceil(total / limit)
            },
            logs
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getActivityLogs,
    getMyActivity
};
