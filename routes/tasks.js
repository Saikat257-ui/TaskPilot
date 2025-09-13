const express = require('express');
const { body, param } = require('express-validator');
const auth = require('../middleware/auth');
const {
    createTask,
    getTasks,
    getTask,
    updateTask,
    deleteTask,
    completeTask,
    setInProgress
} = require('../controllers/taskController');

const router = express.Router();

// Validation rules
const taskValidation = [
    body('title')
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Title must be between 1 and 100 characters'),
    body('description')
        .trim()
        .isLength({ min: 1, max: 1000 })
        .withMessage('Description must be between 1 and 1000 characters'),
    body('dueDate')
        .isISO8601()
        .withMessage('Please provide a valid due date'),
    body('assignedTo')
        .isInt()
        .withMessage('Please provide a valid user ID'),
    body('priority')
        .optional()
        .isIn(['low', 'medium', 'high'])
        .withMessage('Priority must be low, medium, or high')
];

const updateTaskValidation = [
    body('title')
        .optional()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Title must be between 1 and 100 characters'),
    body('description')
        .optional()
        .trim()
        .isLength({ min: 1, max: 1000 })
        .withMessage('Description must be between 1 and 1000 characters'),
    body('dueDate')
        .optional()
        .isISO8601()
        .withMessage('Please provide a valid due date'),
    body('assignedTo')
        .optional()
        .isInt()
        .withMessage('Please provide a valid user ID'),
    body('status')
        .optional()
        .isIn(['pending', 'in-progress', 'completed'])
        .withMessage('Status must be pending, in-progress, or completed'),
    body('priority')
        .optional()
        .isIn(['low', 'medium', 'high'])
        .withMessage('Priority must be low, medium, or high')
];

const idValidation = [
    param('id')
        .isInt()
        .withMessage('Please provide a valid task ID')
];

// Task routes
router.post('/', auth, taskValidation, createTask);
router.get('/', auth, getTasks);

router.get('/:id', auth, idValidation, getTask);
router.put('/:id', auth, idValidation, updateTaskValidation, updateTask);
router.delete('/:id', auth, idValidation, deleteTask);

// Status changes
router.patch('/:id/complete', auth, idValidation, completeTask);
router.patch('/:id/in-progress', auth, idValidation, setInProgress);

module.exports = router;
