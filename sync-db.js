require('dotenv').config();
const { sequelize } = require('./config/database');
require('./models');

sequelize.sync({ alter: true }).then(() => {
    console.log('Database synchronized');
    process.exit(0);
}).catch(err => {
    console.error('Failed to synchronize database', err);
    process.exit(1);
});
