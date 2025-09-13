const multer = require('multer');
const supabase = require('../config/supabase');
const path = require('path');

// Use memory storage to process files before uploading to Supabase
const storage = multer.memoryStorage();

// File filter for avatars (images only)
const avatarFileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, and GIF are allowed.'), false);
    }
};

// Multer instance for avatar uploads
const upload = multer({
    storage: storage,
    fileFilter: avatarFileFilter,
    limits: {
        fileSize: 1024 * 1024 * 5 // 5MB limit
    }
});

// Middleware to upload avatar to Supabase
const uploadAvatarToSupabase = async (req, res, next) => {
    if (!req.file) {
        return next();
    }

    const file = req.file;
    const fileName = `avatars/${req.user.id}-${Date.now()}${path.extname(file.originalname)}`;

    try {
        const { data, error } = await supabase.storage
            .from(process.env.SUPABASE_BUCKET)
            .upload(fileName, file.buffer, {
                contentType: file.mimetype,
                upsert: true
            });

        if (error) {
            throw error;
        }

        // Get public URL
        const { publicURL, error: urlError } = supabase.storage
            .from(process.env.SUPABASE_BUCKET)
            .getPublicUrl(fileName);

        if (urlError) {
            throw urlError;
        }

        req.file.publicUrl = publicURL;
        next();

    } catch (error) {
        console.error('Error uploading to Supabase:', error);
        return res.status(500).json({ 
            success: false, 
            message: 'Failed to upload avatar.',
            error: error.message
        });
    }
};

module.exports = {
    uploadAvatar: upload.single('avatar'),
    uploadAvatarToSupabase
};
