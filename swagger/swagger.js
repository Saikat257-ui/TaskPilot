const swaggerJsdoc = require('swagger-jsdoc');
const config = require('../config/config');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Task Management API',
            version: '1.0.0',
            description: 'A comprehensive task management REST API with authentication, CRUD operations, file uploads, and analytics',
            contact: {
                name: 'API Support',
                email: 'support@taskmanagement.com'
            }
        },
        servers: [
            {
                url: process.env.NODE_ENV === 'production' 
                    ? process.env.PRODUCTION_URL || 'https://api.taskmanagement.com'
                    : `http://localhost:${config.port}`,
                description: process.env.NODE_ENV === 'production' ? 'Production server' : 'Development server'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT'
                }
            },
            schemas: {
                Error: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        message: {
                            type: 'string',
                            example: 'Error message'
                        },
                        code: {
                            type: 'integer',
                            example: 400
                        }
                    }
                },
                User: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            example: '60d5ecb74b24c24d4c8e4e5a'
                        },
                        name: {
                            type: 'string',
                            example: 'John Doe'
                        },
                        email: {
                            type: 'string',
                            example: 'john@example.com'
                        },
                        role: {
                            type: 'string',
                            enum: ['user', 'admin'],
                            example: 'user'
                        },
                        avatar: {
                            type: 'string',
                            nullable: true,
                            example: '/uploads/avatars/avatar-123456789.jpg'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2023-01-01T00:00:00.000Z'
                        }
                    }
                },
                Task: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            example: '60d5ecb74b24c24d4c8e4e5b'
                        },
                        title: {
                            type: 'string',
                            example: 'Complete project documentation'
                        },
                        description: {
                            type: 'string',
                            example: 'Write comprehensive documentation for the new API endpoints'
                        },
                        status: {
                            type: 'string',
                            enum: ['pending', 'in-progress', 'completed'],
                            example: 'pending'
                        },
                        priority: {
                            type: 'string',
                            enum: ['low', 'medium', 'high'],
                            example: 'medium'
                        },
                        dueDate: {
                            type: 'string',
                            format: 'date-time',
                            example: '2023-12-31T23:59:59.000Z'
                        },
                        assignedTo: {
                            $ref: '#/components/schemas/User'
                        },
                        createdBy: {
                            $ref: '#/components/schemas/User'
                        },
                        attachments: {
                            type: 'array',
                            items: {
                                type: 'object',
                                properties: {
                                    filename: {
                                        type: 'string',
                                        example: 'attachment-123456789.pdf'
                                    },
                                    originalName: {
                                        type: 'string',
                                        example: 'document.pdf'
                                    },
                                    path: {
                                        type: 'string',
                                        example: '/uploads/attachments/attachment-123456789.pdf'
                                    },
                                    mimetype: {
                                        type: 'string',
                                        example: 'application/pdf'
                                    },
                                    size: {
                                        type: 'integer',
                                        example: 1024000
                                    },
                                    uploadedAt: {
                                        type: 'string',
                                        format: 'date-time',
                                        example: '2023-01-01T00:00:00.000Z'
                                    }
                                }
                            }
                        },
                        comments: {
                            type: 'array',
                            items: {
                                $ref: '#/components/schemas/Comment'
                            }
                        },
                        completedAt: {
                            type: 'string',
                            format: 'date-time',
                            nullable: true,
                            example: '2023-01-01T00:00:00.000Z'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2023-01-01T00:00:00.000Z'
                        },
                        updatedAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2023-01-01T00:00:00.000Z'
                        }
                    }
                },
                Comment: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            example: '60d5ecb74b24c24d4c8e4e5c'
                        },
                        text: {
                            type: 'string',
                            example: 'This task is progressing well'
                        },
                        postedBy: {
                            $ref: '#/components/schemas/User'
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2023-01-01T00:00:00.000Z'
                        }
                    }
                },
                Notification: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            example: '60d5ecb74b24c24d4c8e4e5d'
                        },
                        type: {
                            type: 'string',
                            enum: ['task_assigned', 'task_completed', 'comment_added', 'task_due', 'task_overdue'],
                            example: 'task_assigned'
                        },
                        title: {
                            type: 'string',
                            example: 'New Task Assigned'
                        },
                        message: {
                            type: 'string',
                            example: 'You have been assigned a new task: Complete project documentation'
                        },
                        relatedTask: {
                            type: 'object',
                            properties: {
                                id: {
                                    type: 'string',
                                    example: '60d5ecb74b24c24d4c8e4e5b'
                                },
                                title: {
                                    type: 'string',
                                    example: 'Complete project documentation'
                                },
                                status: {
                                    type: 'string',
                                    example: 'pending'
                                }
                            }
                        },
                        isRead: {
                            type: 'boolean',
                            example: false
                        },
                        createdAt: {
                            type: 'string',
                            format: 'date-time',
                            example: '2023-01-01T00:00:00.000Z'
                        }
                    }
                }
            }
        },
        security: [
            {
                bearerAuth: []
            }
        ]
    },
    apis: ['./routes/*.js', './controllers/*.js'] // Paths to files containing OpenAPI definitions
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
