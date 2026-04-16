const express = require('express');
const AdminController = require('../controllers/AdminController');

const router = express.Router();

/**
 * GET /api/admin/routes
 * Returns all registered Express routes
 * No authentication required (protected by CORS)
 */
router.get('/routes', (req, res, next) => {
  AdminController.getRoutes(req, res, next);
});

/**
 * POST /api/admin/generate-entity
 * Generates entity files from schema definition
 * No authentication required (protected by CORS)
 */
router.post('/generate-entity', (req, res, next) => {
  AdminController.generateEntity(req, res, next);
});

/**
 * GET /api/admin/entities
 * Lists all registered entities
 * No authentication required (protected by CORS)
 */
router.get('/entities', (req, res, next) => {
  AdminController.getEntities(req, res, next);
});

module.exports = router;
