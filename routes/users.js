const express = require('express');
const { body } = require('express-validator');
const auth = require('../middleware/auth');
const isAdmin = require('../middleware/admin');
const { uploadAvatar, uploadAvatarToSupabase } = require('../utils/fileUpload');
const {
    getUsers,
    updateProfile,
    uploadAvatar: uploadAvatarController,
    getMyTasks
} = require('../controllers/userController');

const router = express.Router();

// Validation rules
const updateProfileValidation = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Name must be between 2 and 50 characters'),
    body('email')
        .optional()
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    body('newPassword')
        .optional()
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number')
];

// Routes
router.get('/', auth, isAdmin, getUsers);
router.put('/update-profile', auth, updateProfileValidation, updateProfile);
router.post('/upload-avatar', auth, uploadAvatar, uploadAvatarToSupabase, uploadAvatarController);
router.get('/my-tasks', auth, getMyTasks);

module.exports = router;
