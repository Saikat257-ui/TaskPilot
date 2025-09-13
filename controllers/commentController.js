const Task = require('../models/Task');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { validationResult } = require('express-validator');

// @desc    Add comment to task
// @route   POST /api/tasks/:id/comments
// @access  Private
const addComment = async (req, res, next) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0].msg,
                code: 400
            });
        }

        const task = await Task.findById(req.params.id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        // Check if user has permission to comment
        if (
            task.createdBy.toString() !== req.user.id &&
            task.assignedTo.toString() !== req.user.id &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to comment on this task',
                code: 403
            });
        }

        const comment = {
            text: req.body.text,
            postedBy: req.user.id,
            createdAt: new Date()
        };

        task.comments.push(comment);
        await task.save();

        // Populate the new comment
        await task.populate('comments.postedBy', 'name email avatar');
        const newComment = task.comments[task.comments.length - 1];

        // Create notifications for other users involved in the task
        const usersToNotify = [];
        
        // Notify task creator (if not the commenter)
        if (task.createdBy.toString() !== req.user.id) {
            usersToNotify.push(task.createdBy);
        }
        
        // Notify assigned user (if not the commenter and not already added)
        if (task.assignedTo.toString() !== req.user.id && 
            task.assignedTo.toString() !== task.createdBy.toString()) {
            usersToNotify.push(task.assignedTo);
        }

        // Create notifications
        const notifications = usersToNotify.map(userId => ({
            user: userId,
            type: 'comment_added',
            title: 'New Comment Added',
            message: `${req.user.name} commented on task: ${task.title}`,
            relatedTask: task._id
        }));

        if (notifications.length > 0) {
            await Notification.insertMany(notifications);
        }

        // Log activity
        await ActivityLog.create({
            user: req.user.id,
            action: 'comment_added',
            resourceType: 'task',
            resourceId: task._id,
            description: `Added comment to task: ${task.title}`,
            metadata: { commentId: newComment._id },
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.status(201).json({
            success: true,
            message: 'Comment added successfully',
            comment: newComment
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Delete comment from task
// @route   DELETE /api/tasks/:taskId/comments/:commentId
// @access  Private
const deleteComment = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        const comment = task.comments.id(req.params.commentId);

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found',
                code: 404
            });
        }

        // Check if user has permission to delete comment
        if (
            comment.postedBy.toString() !== req.user.id &&
            task.createdBy.toString() !== req.user.id &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this comment',
                code: 403
            });
        }

        task.comments.pull(req.params.commentId);
        await task.save();

        // Log activity
        await ActivityLog.create({
            user: req.user.id,
            action: 'delete',
            resourceType: 'comment',
            resourceId: req.params.commentId,
            description: `Deleted comment from task: ${task.title}`,
            metadata: { taskId: task._id },
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        res.json({
            success: true,
            message: 'Comment deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get comments for a task
// @route   GET /api/tasks/:id/comments
// @access  Private
const getComments = async (req, res, next) => {
    try {
        const task = await Task.findById(req.params.id)
            .populate('comments.postedBy', 'name email avatar')
            .select('comments');

        if (!task) {
            return res.status(404).json({
                success: false,
                message: 'Task not found',
                code: 404
            });
        }

        // Sort comments by creation date (newest first)
        const sortedComments = task.comments.sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );

        res.json({
            success: true,
            count: sortedComments.length,
            comments: sortedComments
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    addComment,
    deleteComment,
    getComments
};
