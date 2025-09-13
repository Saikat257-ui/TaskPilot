const { Task, User, Notification, ActivityLog } = require('../models');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');

// @desc    Create new task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0].msg,
                code: 400
            });
        }

        const assignedUser = await User.findByPk(req.body.assignedTo);
        if (!assignedUser) {
            return res.status(404).json({
                success: false,
                message: 'Assigned user not found',
                code: 404
            });
        }

        const taskData = {
            ...req.body,
            createdBy: req.user.id
        };

        const task = await Task.create(taskData);

        if (req.body.assignedTo !== req.user.id) {
            await Notification.create({
                userId: req.body.assignedTo,
                message: `You have been assigned a new task: ${task.title}`
            });
        }

        await ActivityLog.create({
            userId: req.user.id,
            action: 'create',
            resourceType: 'task',
            resourceId: task.id,
            description: `Created task: ${task.title}`,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.status(201).json({
            success: true,
            message: 'Task created successfully',
            task
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const offset = (page - 1) * limit;

        const where = {};

        if (req.query.status) {
            where.status = req.query.status;
        }

        if (req.query.dueBefore) {
            where.dueDate = { [Op.lte]: new Date(req.query.dueBefore) };
        }

        if (req.query.dueAfter) {
            where.dueDate = { ...where.dueDate, [Op.gte]: new Date(req.query.dueAfter) };
        }

        if (req.query.priority) {
            where.priority = req.query.priority;
        }

        if (req.query.assignedTo) {
            where.assignedTo = req.query.assignedTo;
        }

        if (req.query.search) {
            where[Op.or] = [
                { title: { [Op.iLike]: `%${req.query.search}%` } },
                { description: { [Op.iLike]: `%${req.query.search}%` } }
            ];
        }

        const order = [];
        if (req.query.sortBy) {
            const parts = req.query.sortBy.split(':');
            order.push([parts[0], parts[1] === 'desc' ? 'DESC' : 'ASC']);
        } else {
            order.push(['createdAt', 'DESC']);
        }

        const { rows: tasks, count: total } = await Task.findAndCountAll({
            where,
            include: [
                { model: User, as: 'creator', attributes: ['name', 'email'] },
                { model: User, as: 'assignee', attributes: ['name', 'email'] }
            ],
            limit,
            offset,
            order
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

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
const getTask = async (req, res, next) => {
    try {
        const task = await Task.findByPk(req.params.id, {
            include: [
                { model: User, as: 'creator', attributes: ['name', 'email', 'avatar'] },
                { model: User, as: 'assignee', attributes: ['name', 'email', 'avatar'] }
            ]
        });

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        res.json({
            success: true,
            task
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0].msg,
                code: 400
            });
        }

        const task = await Task.findByPk(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        if (req.body.assignedTo && req.body.assignedTo !== task.assignedTo) {
            const assignedUser = await User.findByPk(req.body.assignedTo);
            if (!assignedUser) {
                return res.status(404).json({
                    success: false,
                    message: 'Assigned user not found',
                    code: 404
                });
            }

            await Notification.create({
                userId: req.body.assignedTo,
                message: `You have been assigned to task: ${task.title}`
            });
        }

        await task.update(req.body);

        await ActivityLog.create({
            userId: req.user.id,
            action: 'update',
            resourceType: 'task',
            resourceId: task.id,
            description: `Updated task: ${task.title}`,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.json({
            success: true,
            message: 'Task updated successfully',
            task
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
    try {
        const task = await Task.findByPk(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        await task.destroy();

        await ActivityLog.create({
            userId: req.user.id,
            action: 'delete',
            resourceType: 'task',
            resourceId: req.params.id,
            description: `Deleted task: ${task.title}`,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.json({
            success: true,
            message: 'Task deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Change task status to completed
// @route   PATCH /api/tasks/:id/complete
// @access  Private
const completeTask = async (req, res, next) => {
    try {
        const task = await Task.findByPk(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        task.status = 'completed';
        await task.save();

        if (task.createdBy !== req.user.id) {
            await Notification.create({
                userId: task.createdBy,
                message: `Task "${task.title}" has been completed`
            });
        }

        await ActivityLog.create({
            userId: req.user.id,
            action: 'status_change',
            resourceType: 'task',
            resourceId: task.id,
            description: `Completed task: ${task.title}`,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.json({
            success: true,
            message: 'Task marked as completed',
            task
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Change task status to in-progress
// @route   PATCH /api/tasks/:id/in-progress
// @access  Private
const setInProgress = async (req, res, next) => {
    try {
        const task = await Task.findByPk(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        if (task.status === 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Cannot change status of completed task',
                code: 400
            });
        }

        task.status = 'in-progress';
        await task.save();

        await ActivityLog.create({
            userId: req.user.id,
            action: 'status_change',
            resourceType: 'task',
            resourceId: task.id,
            description: `Changed task status to in-progress: ${task.title}`,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.json({
            success: true,
            message: 'Task status updated to in-progress',
            task
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createTask,
    getTasks,
    getTask,
    updateTask,
    deleteTask,
    completeTask,
    setInProgress
};
