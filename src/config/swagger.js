'use strict';

const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'VEHIX Backend API',
      version: '1.0.0',
      description:
        'REST API untuk platform marketplace dan estimasi harga kendaraan bekas VEHIX (Node.js + Express + Sequelize + PostgreSQL). Mencakup Modul A-K (REQ-1 s.d. REQ-76).',
    },
    servers: [
      {
        url: '/',
        description: 'Current Server',
      },
      {
        url: 'http://localhost:3000',
        description: 'Local Development Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: [path.join(__dirname, '..', 'routes', '*.js').replace(/\\/g, '/')],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
