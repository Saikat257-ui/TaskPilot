const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ActivityLog = sequelize.define('ActivityLog', {
    action: {
        type: DataTypes.STRING,
        allowNull: false
    },
    resourceType: {
        type: DataTypes.STRING,
        allowNull: false
    },
    resourceId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    description: {
        type: DataTypes.STRING
    },
    ipAddress: {
        type: DataTypes.STRING
    },
    userAgent: {
        type: DataTypes.STRING
    }
});

module.exports = ActivityLog;
