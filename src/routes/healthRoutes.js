const express = require('express');
const { getConnectionStatus } = require('../config/database');
const { sendSuccess } = require('../utils/responses');

const router = express.Router();

/**
 * GET /health
 * Health check endpoint
 * Public endpoint - no authentication required
 * Returns server status and MongoDB connectivity
 */
router.get('/health', (req, res) => {
  const isConnected = getConnectionStatus();

  const response = {
    status: isConnected ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    mongodb: isConnected ? 'connected' : 'disconnected',
  };

  const statusCode = isConnected ? 200 : 503;
  res.status(statusCode).json(response);
});

module.exports = router;
