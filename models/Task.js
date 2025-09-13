const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Task = sequelize.define('Task', {
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT
    },
    status: {
        type: DataTypes.STRING,
        defaultValue: 'pending'
    },
    priority: {
        type: DataTypes.STRING,
        defaultValue: 'medium'
    },
    dueDate: {
        type: DataTypes.DATE
    },
    completedAt: {
        type: DataTypes.DATE
    }
});

module.exports = Task;
