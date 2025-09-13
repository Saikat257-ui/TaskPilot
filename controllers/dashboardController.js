const { Op } = require('sequelize');
const { sequelize } = require('../config/database');
const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');

// @desc    Get dashboard statistics
// @route   GET /api/dashboard/stats
// @access  Private
const getDashboardStats = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const isAdmin = req.user.role === 'admin';

        // Base filter - admins see all, users see only their tasks
        const taskFilter = isAdmin ? {} : {
            [Op.or]: [
                { assignedTo: userId },
                { createdBy: userId }
            ]
        };

        // Total tasks
        const totalTasks = await Task.count({ where: taskFilter });

        // Tasks by status
        const tasksByStatusRaw = await Task.findAll({
            where: taskFilter,
            attributes: ['status', [sequelize.fn('COUNT', sequelize.col('status')), 'count']],
            group: ['status']
        });

        const statusCounts = {
            pending: 0,
            'in-progress': 0,
            completed: 0
        };

        tasksByStatusRaw.forEach(status => {
            statusCounts[status.get('status')] = status.get('count');
        });

        // Tasks due today
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const tasksDueToday = await Task.count({
            where: {
                ...taskFilter,
                dueDate: {
                    [Op.gte]: today.setHours(0, 0, 0, 0),
                    [Op.lt]: tomorrow.setHours(0, 0, 0, 0)
                },
                status: { [Op.ne]: 'completed' }
            }
        });

        // Overdue tasks
        const overdueTasks = await Task.count({
            where: {
                ...taskFilter,
                dueDate: { [Op.lt]: today },
                status: { [Op.ne]: 'completed' }
            }
        });

        // Tasks completed this week
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

        const tasksCompletedThisWeek = await Task.count({
            where: {
                ...taskFilter,
                status: 'completed',
                completedAt: { [Op.gte]: oneWeekAgo }
            }
        });

        // My assigned tasks (if not admin)
        let myAssignedTasks = 0;
        if (!isAdmin) {
            myAssignedTasks = await Task.count({
                where: {
                    assignedTo: userId,
                    status: { [Op.ne]: 'completed' }
                }
            });
        }

        let userStats = [];
        
        // Users with most assigned tasks (admin only)
        if (isAdmin) {
            userStats = await User.findAll({
                attributes: [
                    'name',
                    'email',
                    [sequelize.fn('COUNT', sequelize.col('assignedTasks.id')), 'totalTasks'],
                    [sequelize.literal(`COUNT(CASE WHEN "assignedTasks"."status" != 'completed' THEN 1 END)`), 'activeTasks']
                ],
                include: [{
                    model: Task,
                    as: 'assignedTasks',
                    attributes: []
                }],
                group: ['User.id'],
                order: [[sequelize.literal('activeTasks'), 'DESC']],
                limit: 5,
                subQuery:false
            });
        }

        // Recent activity (last 7 days)
        const recentTasks = await Task.findAll({
            where: {
                ...taskFilter,
                createdAt: { [Op.gte]: oneWeekAgo }
            },
            include: [
                { model: User, as: 'creator', attributes: ['name', 'email'] },
                { model: User, as: 'assignee', attributes: ['name', 'email'] }
            ],
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        // Priority distribution
        const tasksByPriorityRaw = await Task.findAll({
            where: taskFilter,
            attributes: ['priority', [sequelize.fn('COUNT', sequelize.col('priority')), 'count']],
            group: ['priority']
        });

        const priorityCounts = {
            low: 0,
            medium: 0,
            high: 0
        };

        tasksByPriorityRaw.forEach(priority => {
            priorityCounts[priority.get('priority')] = priority.get('count');
        });

        // Completion rate (percentage of completed tasks)
        const completionRate = totalTasks > 0 
            ? Math.round((statusCounts.completed / totalTasks) * 100) 
            : 0;

        const stats = {
            summary: {
                totalTasks,
                tasksDueToday,
                overdueTasks,
                tasksCompletedThisWeek,
                completionRate,
                ...(isAdmin ? {} : { myAssignedTasks })
            },
            tasksByStatus: statusCounts,
            tasksByPriority: priorityCounts,
            recentTasks,
            ...(isAdmin ? { topUsers: userStats } : {})
        };

        res.json({
            success: true,
            stats
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get weekly task trends
// @route   GET /api/dashboard/trends
// @access  Private
const getWeeklyTrends = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const isAdmin = req.user.role === 'admin';

        // Base filter
        const taskFilter = isAdmin ? {} : {
            [Op.or]: [
                { assignedTo: userId },
                { createdBy: userId }
            ]
        };

        // Get data for the last 7 days
        const trends = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const startOfDay = new Date(date.setHours(0, 0, 0, 0));
            const endOfDay = new Date(date.setHours(23, 59, 59, 999));

            const tasksCreated = await Task.count({
                where: {
                    ...taskFilter,
                    createdAt: {
                        [Op.gte]: startOfDay,
                        [Op.lte]: endOfDay
                    }
                }
            });

            const tasksCompleted = await Task.count({
                where: {
                    ...taskFilter,
                    completedAt: {
                        [Op.gte]: startOfDay,
                        [Op.lte]: endOfDay
                    }
                }
            });

            trends.push({
                date: startOfDay.toISOString().split('T')[0],
                tasksCreated,
                tasksCompleted
            });
        }

        res.json({
            success: true,
            trends
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get task analytics by date range
// @route   GET /api/dashboard/analytics
// @access  Private
const getTaskAnalytics = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const userId = req.user.id;
        const isAdmin = req.user.role === 'admin';

        if (!startDate || !endDate) {
            return res.status(400).json({
                success: false,
                message: 'Start date and end date are required',
                code: 400
            });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        // Base filter
        const taskFilter = {
            createdAt: { [Op.gte]: start, [Op.lte]: end },
            ...(isAdmin ? {} : {
                [Op.or]: [
                    { assignedTo: userId },
                    { createdBy: userId }
                ]
            })
        };

        // Total tasks in date range
        const totalTasks = await Task.count({ where: taskFilter });

        // Tasks by status in date range
        const statusAnalyticsRaw = await Task.findAll({
            where: taskFilter,
            attributes: ['status', [sequelize.fn('COUNT', sequelize.col('status')), 'count']],
            group: ['status']
        });
        
        const statusAnalytics = statusAnalyticsRaw.map(item => ({
            _id: item.get('status'),
            count: item.get('count')
        }));

        // Average completion time
        const completedTasks = await Task.findAll({
            where: {
                ...taskFilter,
                status: 'completed',
                completedAt: { [Op.ne]: null }
            }
        });

        let avgCompletionTime = 0;
        if (completedTasks.length > 0) {
            const totalCompletionTime = completedTasks.reduce((acc, task) => {
                const created = new Date(task.createdAt);
                const completed = new Date(task.completedAt);
                return acc + (completed - created);
            }, 0);
            
            avgCompletionTime = Math.round(totalCompletionTime / completedTasks.length / (1000 * 60 * 60 * 24)); // in days
        }

        // Most productive users (admin only)
        let productiveUsers = [];
        if (isAdmin) {
            productiveUsers = await User.findAll({
                attributes: [
                    'name',
                    'email',
                    [sequelize.fn('COUNT', sequelize.col('completedTasks.id')), 'completedTasksCount']
                ],
                include: [{
                    model: Task,
                    as: 'completedTasks',
                    attributes: [],
                    where: {
                        status: 'completed',
                        createdAt: { [Op.gte]: start, [Op.lte]: end }
                    }
                }],
                group: ['User.id'],
                order: [[sequelize.literal('completedTasksCount'), 'DESC']],
                limit: 5,
                subQuery:false
            });
        }

        res.json({
            success: true,
            analytics: {
                dateRange: { startDate, endDate },
                totalTasks,
                statusBreakdown: statusAnalytics,
                avgCompletionTime,
                ...(isAdmin ? { productiveUsers } : {})
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getDashboardStats,
    getWeeklyTrends,
    getTaskAnalytics
};
