const { User, Task, ActivityLog } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 20;
        const offset = (page - 1) * limit;

        const { rows: users, count: total } = await User.findAndCountAll({
            attributes: { exclude: ['password'] },
            include: [
                {
                    model: Task,
                    as: 'assignedTasks',
                    attributes: []
                }
            ],
            limit,
            offset,
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            count: users.length,
            total,
            pagination: {
                page,
                limit,
                pages: Math.ceil(total / limit)
            },
            users
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update user profile
// @route   PUT /api/users/update-profile
// @access  Private
const updateProfile = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0].msg,
                code: 400
            });
        }

        const { name, email, currentPassword, newPassword } = req.body;

        const user = await User.findByPk(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
                code: 404
            });
        }

        if (name) user.name = name;
        if (email) user.email = email;

        if (newPassword) {
            if (!currentPassword) {
                return res.status(400).json({
                    success: false,
                    message: 'Current password is required to set new password',
                    code: 400
                });
            }

            const isMatch = await user.matchPassword(currentPassword);
            if (!isMatch) {
                return res.status(400).json({
                    success: false,
                    message: 'Current password is incorrect',
                    code: 400
                });
            }

            user.password = newPassword;
        }

        await user.save();

        await ActivityLog.create({
            userId: user.id,
            action: 'update',
            resourceType: 'user',
            resourceId: user.id,
            description: 'User profile updated',
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                avatar: user.avatar
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Upload user avatar
// @route   POST /api/users/upload-avatar
// @access  Private
const uploadAvatar = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a file',
                code: 400
            });
        }

        const user = await User.findByPk(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found',
                code: 404
            });
        }

        user.avatar = req.file.publicUrl;
        await user.save();

        res.json({
            success: true,
            message: 'Avatar uploaded successfully',
            avatar: user.avatar
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get my tasks
// @route   GET /api/users/my-tasks
// @access  Private
const getMyTasks = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const offset = (page - 1) * limit;

        const where = { assignedTo: req.user.id };

        if (req.query.status) {
            where.status = req.query.status;
        }

        if (req.query.dueBefore) {
            where.dueDate = { [Op.lte]: new Date(req.query.dueBefore) };
        }

        if (req.query.dueAfter) {
            where.dueDate = { ...where.dueDate, [Op.gte]: new Date(req.query.dueAfter) };
        }

        const { rows: tasks, count: total } = await Task.findAndCountAll({
            where,
            include: [
                { model: User, as: 'creator', attributes: ['name', 'email'] },
                { model: User, as: 'assignee', attributes: ['name', 'email'] }
            ],
            limit,
            offset,
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            count: tasks.length,
            total,
            pagination: {
                page,
                limit,
                pages: Math.ceil(total / limit)
            },
            tasks
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getUsers,
    updateProfile,
    uploadAvatar,
    getMyTasks
};
