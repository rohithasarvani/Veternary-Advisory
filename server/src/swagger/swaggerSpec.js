const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Vet Darpan API',
      version: '5.0.0',
      description:
        'Livestock feed planning API using the supplied ICAR 2024 and veterinary feed tables. Crop recommendation is not part of this version. OTP/SMS and Google sign-in run in development mode (OTP is returned in the response) until a gateway is configured.',
    },
    servers: [{ url: 'http://localhost:4000', description: 'Local dev' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [path.join(__dirname, '..', 'routes', '*.js')],
};

module.exports = swaggerJsdoc(options);
