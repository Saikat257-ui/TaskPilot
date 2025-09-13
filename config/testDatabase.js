const { Sequelize } = require('sequelize');
const { sequelize } = require('./database');

const connectTestDB = async () => {
    try {
        await sequelize.authenticate();
        await sequelize.sync({ force: true });
        console.log('Test database connected and synced');
    } catch (error) {
        console.error('Unable to connect to the test database:', error);
        process.exit(1);
    }
};

const disconnectTestDB = async () => {
    try {
        await sequelize.close();
        console.log('Test database disconnected');
    } catch (error) {
        console.error('Error disconnecting from the test database:', error);
    }
};

module.exports = { connectTestDB, disconnectTestDB };
