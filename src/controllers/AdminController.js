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
   * Parses Mongoose schemas to return field information for each entity
   * Returns array of { name, fields } objects
   */
  async getEntities(req, res, next) {
    try {
      const modelsDir = path.join('src', 'models');
      const files = fs.readdirSync(modelsDir);

      const entityFiles = files
        .filter(file => file.endsWith('.js') && !file.startsWith('index'));

      const entities = entityFiles.map(file => {
        const entityName = file.replace('.js', '');
        let fields = [];

        try {
          const modelPath = path.join(process.cwd(), modelsDir, file);
          const Model = require(modelPath);
          const schemaPaths = Model.schema ? Model.schema.paths : {};
          const excludedFields = ['_id', '__v', 'createdAt', 'updatedAt'];

          fields = Object.keys(schemaPaths)
            .filter(fieldName => !excludedFields.includes(fieldName))
            .map(fieldName => {
              const schemaPath = schemaPaths[fieldName];
              const field = {
                name: fieldName,
                type: schemaPath.instance || 'String',
                required: !!schemaPath.isRequired,
              };

              // Build validations object with only non-null values
              const validations = {};

              // Enum values
              if (schemaPath.enumValues && schemaPath.enumValues.length > 0) {
                validations.enum = schemaPath.enumValues;
              }

              // Ref for ObjectId
              if (schemaPath.options && schemaPath.options.ref) {
                validations.ref = schemaPath.options.ref;
              }

              // Extract validators (minlength, maxlength, min, max, match)
              if (schemaPath.validators && Array.isArray(schemaPath.validators)) {
                for (const validator of schemaPath.validators) {
                  if (validator.type === 'minlength' || validator.type === 'minLength') {
                    validations.minlength = validator.minlength != null ? validator.minlength : validator.value;
                  } else if (validator.type === 'maxlength' || validator.type === 'maxLength') {
                    validations.maxlength = validator.maxlength != null ? validator.maxlength : validator.value;
                  } else if (validator.type === 'min') {
                    validations.min = validator.min != null ? validator.min : validator.value;
                  } else if (validator.type === 'max') {
                    validations.max = validator.max != null ? validator.max : validator.value;
                  } else if (validator.type === 'regexp') {
                    validations.match = validator.regexp ? validator.regexp.toString() : null;
                  }
                }
              }

              // Only include validations if there are any
              if (Object.keys(validations).length > 0) {
                field.validations = validations;
              }

              return field;
            });
        } catch (err) {
          logger.warn(`Could not parse schema for model ${entityName}: ${err.message}`);
        }

        return { name: entityName, fields };
      });

      sendSuccess(res, { entities }, 'Entities retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AdminController();
