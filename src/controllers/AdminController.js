const fs = require('fs');
const path = require('path');
const RouteIntrospectionService = require('../services/RouteIntrospectionService');
const CodeGenerationService = require('../services/CodeGenerationService');
const { sendSuccess, sendError } = require('../utils/responses');
const logger = require('../config/logger');

/**
 * AdminController - HTTP handlers for admin panel endpoints
 */
class AdminController {
  /**
   * GET /api/admin/routes
   * Returns all registered Express routes via RouteIntrospectionService
   */
  async getRoutes(req, res, next) {
    try {
      const routes = RouteIntrospectionService.getRegisteredRoutes(req.app);
      sendSuccess(res, { routes }, 'Routes retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/admin/generate-entity
   * Generates all 7 entity files and registers routes in app.js
   * Returns 409 if entity files already exist
   */
  async generateEntity(req, res, next) {
    try {
      const entitySchema = req.body;

      // Check for conflicts before generating
      if (entitySchema.entityName) {
        const conflicts = CodeGenerationService.checkConflicts(entitySchema.entityName);
        if (conflicts.length > 0) {
          return sendError(res, 'Entity already exists', 409, 'CONFLICT', { conflicts });
        }
      }

      const result = CodeGenerationService.generateEntity(entitySchema);

      logger.info(`Entity generated: ${entitySchema.entityName}`);
      sendSuccess(res, result, 'Entity generated successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/admin/entities
   * Lists registered entities by reading filenames from src/models/ directory
   * Strips .js extension and excludes index files
   */
  async getEntities(req, res, next) {
    try {
      const modelsDir = path.join('src', 'models');
      const files = fs.readdirSync(modelsDir);

      const entities = files
        .filter(file => file.endsWith('.js') && !file.startsWith('index'))
        .map(file => file.replace('.js', ''));

      sendSuccess(res, { entities }, 'Entities retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AdminController();
