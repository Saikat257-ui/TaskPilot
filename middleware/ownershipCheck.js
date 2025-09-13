const Task = require('../models/Task');

const isOwnerOrAssigned = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        // Check if user is the creator or assigned user or admin
        if (
            task.createdBy.toString() === req.user._id.toString() ||
            task.assignedTo.toString() === req.user._id.toString() ||
            req.user.role === 'admin'
        ) {
            req.task = task;
            next();
        } else {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this task',
                code: 403
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Server error checking task ownership',
            code: 500
        });
    }
};

const isCreatorOnly = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        // Check if user is the creator or admin
        if (
            task.createdBy.toString() === req.user._id.toString() ||
            req.user.role === 'admin'
        ) {
            req.task = task;
            next();
        } else {
            return res.status(403).json({
                success: false,
                message: 'Only task creator can perform this action',
                code: 403
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Server error checking task ownership',
            code: 500
        });
    }
};

module.exports = { isOwnerOrAssigned, isCreatorOnly };
