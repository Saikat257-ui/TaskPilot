require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY; // Use service key for admin actions
const bucketName = process.env.SUPABASE_BUCKET;

if (!supabaseUrl || !supabaseKey || !bucketName) {
    console.error('Supabase URL, service key, or bucket name not provided.');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const createBucket = async () => {
    try {
        const { data, error } = await supabase.storage.createBucket(bucketName, {
            public: true, // Set to true for public access
        });

        if (error) {
            if (error.message.includes('already exists')) {
                console.log(`Bucket "${bucketName}" already exists.`);
            } else {
                throw error;
            }
        } else {
            console.log(`Bucket "${bucketName}" created successfully.`);
        }
    } catch (error) {
        console.error('Error creating bucket:', error.message);
    }
};

createBucket();
