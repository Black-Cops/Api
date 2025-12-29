/**
 * AI API Antiglobal Proxy Service
 * 
 * Main Express server for the MVP AI API service.
 * Routes requests through antigravity-claude-proxy for free AI model access.
 */

require('dotenv').config();

const express = require('express');
const chatRoutes = require('./routes/chat');
const { PROXY_URL } = require('./config/models');

// Create Express app
const app = express();

// Configuration
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: '10mb' })); // Parse JSON bodies, 10MB limit
app.use(express.urlencoded({ extended: true }));

// Request logging middleware (development)
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  if (process.env.NODE_ENV !== 'production') {
    console.log(`  Headers: ${JSON.stringify(req.headers, null, 2)}`);
  }
  next();
});

// Health check endpoint (root path)
app.get('/', (req, res) => {
  res.json({
    service: 'AI API Antigravity Proxy Service',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      chat: 'POST /api/chat',
      models: 'GET /api/models',
      health: 'GET /api/health'
    },
    proxy: {
      url: PROXY_URL
    }
  });
});

// Mount API routes
app.use('/api', chatRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  
  res.status(500).json({
    status: 'error',
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'production' 
        ? 'An unexpected error occurred' 
        : err.message
    }
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log('AI API Antigravity Proxy Service');
  console.log('='.repeat(60));
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Proxy URL: ${PROXY_URL}`);
  console.log('');
  console.log('Available endpoints:');
  console.log(`  GET  /              - Service info`);
  console.log(`  GET  /api/health    - Health check`);
  console.log(`  GET  /api/models    - List available models`);
  console.log(`  POST /api/chat      - Send chat message`);
  console.log('='.repeat(60));
});

// Graceful shutdown
const shutdown = (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  
  server.close((err) => {
    if (err) {
      console.error('Error during shutdown:', err);
      process.exit(1);
    }
    console.log('Server closed.');
    process.exit(0);
  });
  
  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = app;
