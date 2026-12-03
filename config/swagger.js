import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Dream Catcher API',
      version: '1.0.0',
      description: 'REST API for storing and AI-interpreting dream journal entries',
    },
    servers: [{ url: '/api' }],
    components: {
      schemas: {
        Dream: {
          type: 'object',
          properties: {
            id:             { type: 'integer', example: 1 },
            dream_text:     { type: 'string',  example: 'I was flying over a vast ocean.' },
            interpretation: { type: 'string',  example: 'Flying often symbolises a desire for freedom...' },
            created_at:     { type: 'string', format: 'date-time', example: '2024-01-15T08:30:00.000Z' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            type:  { type: 'string' },
          },
        },
      },
    },
  },
  apis: ['./routes/dreams.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
