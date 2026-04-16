const fs = require('fs');
const path = require('path');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

/**
 * CodeGenerationService - Generates entity files following the layered architecture pattern
 * Produces 7 files: Model, Repository, Service, Controller, Routes, Validators, and app.js registration
 */
class CodeGenerationService {
  /**
   * Convert PascalCase name to camelCase
   * @param {string} name - PascalCase name (e.g., "Product")
   * @returns {string} camelCase name (e.g., "product")
   */
  toCamelCase(name) {
    return name.charAt(0).toLowerCase() + name.slice(1);
  }

  /**
   * Simple pluralization
   * @param {string} name - Singular name
   * @returns {string} Pluralized name
   */
  toPlural(name) {
    if (name.endsWith('s') || name.endsWith('x') || name.endsWith('z') || name.endsWith('ch') || name.endsWith('sh')) {
      return name + 'es';
    }
    if (name.endsWith('y') && !['a', 'e', 'i', 'o', 'u'].includes(name.charAt(name.length - 2).toLowerCase())) {
      return name.slice(0, -1) + 'ies';
    }
    return name + 's';
  }

  /**
   * Get all 7 file paths for an entity
   * @param {string} entityName - PascalCase entity name
   * @returns {Object} Map of file type to file path
   */
  getFilePaths(entityName) {
    const camelName = this.toCamelCase(entityName);
    return {
      model: path.join('src', 'models', `${entityName}.js`),
      repository: path.join('src', 'repositories', `${entityName}Repository.js`),
      service: path.join('src', 'services', `${entityName}Service.js`),
      controller: path.join('src', 'controllers', `${entityName}Controller.js`),
      routes: path.join('src', 'routes', `${camelName}Routes.js`),
      validators: path.join('src', 'validators', `${camelName}Schemas.js`),
      app: path.join('src', 'app.js'),
    };
  }

  /**
   * Check for existing files that would conflict
   * @param {string} entityName - PascalCase entity name
   * @returns {string[]} Array of conflicting file paths
   */
  checkConflicts(entityName) {
    const filePaths = this.getFilePaths(entityName);
    const conflicts = [];

    for (const [key, filePath] of Object.entries(filePaths)) {
      if (key === 'app') continue; // app.js always exists
      if (fs.existsSync(filePath)) {
        conflicts.push(filePath);
      }
    }

    return conflicts;
  }

  /**
   * Validate entity schema
   * @param {Object} schema - Entity schema
   * @throws {AppError} If schema is invalid
   */
  validateSchema(schema) {
    const errors = [];

    if (!schema.entityName || typeof schema.entityName !== 'string') {
      errors.push({ field: 'entityName', message: 'Entity name is required' });
    } else if (!/^[A-Z][a-zA-Z0-9]*$/.test(schema.entityName)) {
      errors.push({ field: 'entityName', message: 'Entity name must be PascalCase (start with uppercase, alphanumeric only)' });
    }

    if (!schema.fields || !Array.isArray(schema.fields) || schema.fields.length === 0) {
      errors.push({ field: 'fields', message: 'At least one field is required' });
    } else {
      const reservedNames = ['_id', '__v', 'createdAt', 'updatedAt'];
      const validTypes = ['String', 'Number', 'Boolean', 'Date', 'ObjectId', 'Array'];

      schema.fields.forEach((field, index) => {
        if (!field.name || typeof field.name !== 'string') {
          errors.push({ field: `fields[${index}].name`, message: 'Field name is required' });
        } else if (reservedNames.includes(field.name)) {
          errors.push({ field: `fields[${index}].name`, message: `Field name "${field.name}" is reserved` });
        }

        if (!field.type || !validTypes.includes(field.type)) {
          errors.push({ field: `fields[${index}].type`, message: `Field type must be one of: ${validTypes.join(', ')}` });
        }

        if (field.type === 'ObjectId' && !field.ref) {
          errors.push({ field: `fields[${index}].ref`, message: 'ObjectId fields require a ref model' });
        }
      });
    }

    if (errors.length > 0) {
      throw new AppError('Validation failed', 400, errors);
    }
  }

  /**
   * Generate Mongoose model file content
   * @param {Object} schema - Entity schema
   * @returns {string} Model file content
   */
  generateModel(schema) {
    const { entityName, fields } = schema;

    const fieldDefinitions = fields.map(field => {
      const lines = [];
      lines.push(`    ${field.name}: {`);

      // Type
      if (field.type === 'ObjectId') {
        lines.push(`      type: mongoose.Schema.Types.ObjectId,`);
        lines.push(`      ref: '${field.ref}',`);
      } else {
        lines.push(`      type: ${field.type},`);
      }

      // Required
      if (field.required) {
        lines.push(`      required: [true, '${field.name} is required'],`);
      }

      // Default
      if (field.default !== null && field.default !== undefined) {
        if (typeof field.default === 'string') {
          lines.push(`      default: '${field.default}',`);
        } else {
          lines.push(`      default: ${field.default},`);
        }
      }

      // Validations
      if (field.validations) {
        if (field.validations.minlength != null) {
          lines.push(`      minlength: [${field.validations.minlength}, '${field.name} must be at least ${field.validations.minlength} characters'],`);
        }
        if (field.validations.maxlength != null) {
          lines.push(`      maxlength: [${field.validations.maxlength}, '${field.name} cannot exceed ${field.validations.maxlength} characters'],`);
        }
        if (field.validations.min != null) {
          lines.push(`      min: [${field.validations.min}, '${field.name} must be at least ${field.validations.min}'],`);
        }
        if (field.validations.max != null) {
          lines.push(`      max: [${field.validations.max}, '${field.name} cannot exceed ${field.validations.max}'],`);
        }
        if (field.validations.enum && Array.isArray(field.validations.enum) && field.validations.enum.length > 0) {
          const enumValues = field.validations.enum.map(v => `'${v}'`).join(', ');
          lines.push(`      enum: {`);
          lines.push(`        values: [${enumValues}],`);
          lines.push(`        message: '${field.name} must be one of: ${field.validations.enum.join(', ')}',`);
          lines.push(`      },`);
        }
        if (field.validations.match) {
          lines.push(`      match: [${field.validations.match}, '${field.name} format is invalid'],`);
        }
      }

      // Trim for String types
      if (field.type === 'String') {
        lines.push(`      trim: true,`);
      }

      lines.push(`    },`);
      return lines.join('\n');
    }).join('\n\n');

    return `const mongoose = require('mongoose');

const ${this.toCamelCase(entityName)}Schema = new mongoose.Schema(
  {
${fieldDefinitions}
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('${entityName}', ${this.toCamelCase(entityName)}Schema);
`;
  }

  /**
   * Generate Repository file content
   * @param {Object} schema - Entity schema
   * @returns {string} Repository file content
   */
  generateRepository(schema) {
    const { entityName } = schema;
    const camelName = this.toCamelCase(entityName);

    return `const ${entityName} = require('../models/${entityName}');
const AppError = require('../utils/AppError');

class ${entityName}Repository {
  /**
   * Create a new ${camelName}
   */
  async create(data) {
    try {
      const ${camelName} = new ${entityName}(data);
      await ${camelName}.save();
      return ${camelName};
    } catch (error) {
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      throw new AppError('Failed to create ${camelName}', 500);
    }
  }

  /**
   * Find ${camelName} by ID
   */
  async findById(id) {
    try {
      const ${camelName} = await ${entityName}.findById(id);
      if (!${camelName}) {
        throw new AppError('${entityName} not found', 404);
      }
      return ${camelName};
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid ${camelName} ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch ${camelName}', 500);
    }
  }

  /**
   * Find all ${camelName}s with filters
   */
  async findAll(filters = {}) {
    try {
      const query = {};
      const ${camelName}s = await ${entityName}.find(query)
        .sort({ createdAt: -1 })
        .limit(filters.limit || 50)
        .skip(filters.skip || 0);

      return ${camelName}s;
    } catch (error) {
      throw new AppError('Failed to fetch ${camelName}s', 500);
    }
  }

  /**
   * Count ${camelName}s
   */
  async count(filters = {}) {
    try {
      const query = {};
      return await ${entityName}.countDocuments(query);
    } catch (error) {
      throw new AppError('Failed to count ${camelName}s', 500);
    }
  }

  /**
   * Update a ${camelName}
   */
  async update(id, updateData) {
    try {
      const ${camelName} = await ${entityName}.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });

      if (!${camelName}) {
        throw new AppError('${entityName} not found', 404);
      }

      return ${camelName};
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid ${camelName} ID', 400);
      }
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update ${camelName}', 500);
    }
  }

  /**
   * Delete a ${camelName}
   */
  async delete(id) {
    try {
      const ${camelName} = await ${entityName}.findByIdAndDelete(id);

      if (!${camelName}) {
        throw new AppError('${entityName} not found', 404);
      }

      return ${camelName};
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid ${camelName} ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete ${camelName}', 500);
    }
  }
}

module.exports = new ${entityName}Repository();
`;
  }

  /**
   * Generate Service file content
   * @param {Object} schema - Entity schema
   * @returns {string} Service file content
   */
  generateService(schema) {
    const { entityName, fields } = schema;
    const camelName = this.toCamelCase(entityName);

    // Build the list of field names for the create/update destructuring
    const fieldNames = fields.map(f => f.name);
    const fieldDestructure = fieldNames.join(', ');

    // Build updateData construction
    const updateLines = fieldNames.map(f =>
      `      if (${f} !== undefined) updateData.${f} = ${f};`
    ).join('\n');

    return `const ${entityName}Repository = require('../repositories/${entityName}Repository');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

class ${entityName}Service {
  /**
   * Create a new ${camelName}
   */
  async create(data) {
    try {
      const ${camelName} = await ${entityName}Repository.create(data);
      logger.info('${entityName} created', { id: ${camelName}._id });
      return ${camelName};
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to create ${camelName}', 500);
    }
  }

  /**
   * Get all ${camelName}s
   */
  async getAll(filters = {}) {
    try {
      const ${camelName}s = await ${entityName}Repository.findAll(filters);
      const total = await ${entityName}Repository.count(filters);

      return {
        ${camelName}s,
        total,
        count: ${camelName}s.length,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch ${camelName}s', 500);
    }
  }

  /**
   * Get ${camelName} by ID
   */
  async getById(id) {
    try {
      const ${camelName} = await ${entityName}Repository.findById(id);
      return ${camelName};
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch ${camelName}', 500);
    }
  }

  /**
   * Update a ${camelName}
   */
  async update(id, data) {
    try {
      const ${camelName} = await ${entityName}Repository.update(id, data);
      logger.info('${entityName} updated', { id });
      return ${camelName};
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update ${camelName}', 500);
    }
  }

  /**
   * Delete a ${camelName}
   */
  async delete(id) {
    try {
      await ${entityName}Repository.delete(id);
      logger.info('${entityName} deleted', { id });
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete ${camelName}', 500);
    }
  }
}

module.exports = new ${entityName}Service();
`;
  }

  /**
   * Generate Controller file content
   * @param {Object} schema - Entity schema
   * @returns {string} Controller file content
   */
  generateController(schema) {
    const { entityName } = schema;
    const camelName = this.toCamelCase(entityName);

    return `const ${entityName}Service = require('../services/${entityName}Service');
const { sendSuccess } = require('../utils/responses');

class ${entityName}Controller {
  /**
   * POST /api/${this.toPlural(camelName)}
   * Create a new ${camelName}
   */
  async create(req, res, next) {
    try {
      const ${camelName} = await ${entityName}Service.create(req.body);
      sendSuccess(res, ${camelName}, '${entityName} created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/${this.toPlural(camelName)}
   * Get all ${camelName}s
   */
  async getAll(req, res, next) {
    try {
      const { limit = 50, skip = 0 } = req.query;
      const filters = {
        limit: parseInt(limit),
        skip: parseInt(skip),
      };

      const result = await ${entityName}Service.getAll(filters);
      sendSuccess(res, result.${camelName}s, '${entityName}s retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/${this.toPlural(camelName)}/:id
   * Get ${camelName} by ID
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const ${camelName} = await ${entityName}Service.getById(id);
      sendSuccess(res, ${camelName}, '${entityName} retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/${this.toPlural(camelName)}/:id
   * Update a ${camelName}
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const ${camelName} = await ${entityName}Service.update(id, req.body);
      sendSuccess(res, ${camelName}, '${entityName} updated successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/${this.toPlural(camelName)}/:id
   * Delete a ${camelName}
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;
      await ${entityName}Service.delete(id);
      sendSuccess(res, { id }, '${entityName} deleted successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ${entityName}Controller();
`;
  }

  /**
   * Generate Routes file content
   * @param {Object} schema - Entity schema
   * @returns {string} Routes file content
   */
  generateRoutes(schema) {
    const { entityName } = schema;
    const camelName = this.toCamelCase(entityName);

    return `const express = require('express');
const ${entityName}Controller = require('../controllers/${entityName}Controller');
const { authMiddleware } = require('../middleware/auth');
const { validateRequest, validateParams } = require('../middleware/validator');
const { create${entityName}Schema, update${entityName}Schema, ${camelName}IdSchema } = require('../validators/${camelName}Schemas');

const router = express.Router();

/**
 * POST /api/${this.toPlural(camelName)}
 * Create a new ${camelName}
 * Requires: authentication
 */
router.post(
  '/',
  authMiddleware,
  validateRequest(create${entityName}Schema),
  (req, res, next) => ${entityName}Controller.create(req, res, next)
);

/**
 * GET /api/${this.toPlural(camelName)}
 * Get all ${camelName}s
 * Requires: authentication
 */
router.get(
  '/',
  authMiddleware,
  (req, res, next) => ${entityName}Controller.getAll(req, res, next)
);

/**
 * GET /api/${this.toPlural(camelName)}/:id
 * Get ${camelName} by ID
 * Requires: authentication
 */
router.get(
  '/:id',
  authMiddleware,
  validateParams(${camelName}IdSchema),
  (req, res, next) => ${entityName}Controller.getById(req, res, next)
);

/**
 * PUT /api/${this.toPlural(camelName)}/:id
 * Update a ${camelName}
 * Requires: authentication
 */
router.put(
  '/:id',
  authMiddleware,
  validateParams(${camelName}IdSchema),
  validateRequest(update${entityName}Schema),
  (req, res, next) => ${entityName}Controller.update(req, res, next)
);

/**
 * DELETE /api/${this.toPlural(camelName)}/:id
 * Delete a ${camelName}
 * Requires: authentication
 */
router.delete(
  '/:id',
  authMiddleware,
  validateParams(${camelName}IdSchema),
  (req, res, next) => ${entityName}Controller.delete(req, res, next)
);

module.exports = router;
`;
  }

  /**
   * Generate Validators file content
   * @param {Object} schema - Entity schema
   * @returns {string} Validators file content
   */
  generateValidators(schema) {
    const { entityName, fields } = schema;
    const camelName = this.toCamelCase(entityName);

    /**
     * Build Joi field rule for a single field
     */
    const buildJoiField = (field, isCreate) => {
      const lines = [];
      const requiredOrOptional = isCreate && field.required ? 'required' : 'optional';

      let chain = '';

      switch (field.type) {
        case 'String':
          chain = `Joi.string()`;
          if (field.validations) {
            if (field.validations.minlength != null) chain += `.min(${field.validations.minlength})`;
            if (field.validations.maxlength != null) chain += `.max(${field.validations.maxlength})`;
            if (field.validations.enum && Array.isArray(field.validations.enum) && field.validations.enum.length > 0) {
              const vals = field.validations.enum.map(v => `'${v}'`).join(', ');
              chain += `.valid(${vals})`;
            }
            if (field.validations.match) {
              chain += `.pattern(${field.validations.match})`;
            }
          }
          break;
        case 'Number':
          chain = `Joi.number()`;
          if (field.validations) {
            if (field.validations.min != null) chain += `.min(${field.validations.min})`;
            if (field.validations.max != null) chain += `.max(${field.validations.max})`;
          }
          break;
        case 'Boolean':
          chain = `Joi.boolean()`;
          break;
        case 'Date':
          chain = `Joi.date()`;
          break;
        case 'ObjectId':
          chain = `Joi.string().regex(/^[0-9a-fA-F]{24}$/)`;
          break;
        case 'Array':
          chain = `Joi.array()`;
          break;
        default:
          chain = `Joi.any()`;
      }

      chain = `  ${field.name}: ${chain}\n    .${requiredOrOptional}()`;

      return chain;
    };

    // Create schema fields
    const createFields = fields.map(f => buildJoiField(f, true)).join(',\n');

    // Update schema fields (all optional)
    const updateFields = fields.map(f => buildJoiField(f, false)).join(',\n');

    return `const Joi = require('joi');

/**
 * Joi validation schemas for ${entityName} endpoints
 */

/**
 * Create ${entityName} schema
 */
const create${entityName}Schema = Joi.object({
${createFields},
});

/**
 * Update ${entityName} schema
 */
const update${entityName}Schema = Joi.object({
${updateFields},
});

/**
 * ${entityName} ID parameter schema
 */
const ${camelName}IdSchema = Joi.object({
  id: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Invalid ${camelName} ID format',
    }),
});

module.exports = {
  create${entityName}Schema,
  update${entityName}Schema,
  ${camelName}IdSchema,
};
`;
  }

  /**
   * Generate the app.js registration snippet (require + app.use)
   * @param {Object} schema - Entity schema
   * @returns {string} Registration code snippet
   */
  registerInApp(schema) {
    const { entityName } = schema;
    const camelName = this.toCamelCase(entityName);
    const pluralName = this.toPlural(camelName);

    const requireLine = `const ${camelName}Routes = require('./routes/${camelName}Routes');`;
    const useLine = `app.use('/api/${pluralName}', ${camelName}Routes);`;

    return { requireLine, useLine };
  }

  /**
   * Write registration lines into src/app.js
   * @param {Object} schema - Entity schema
   */
  writeAppRegistration(schema) {
    const appPath = path.join('src', 'app.js');
    let appContent = fs.readFileSync(appPath, 'utf-8');

    const { requireLine, useLine } = this.registerInApp(schema);

    // Check if already registered
    if (appContent.includes(requireLine)) {
      logger.info(`Routes for ${schema.entityName} already registered in app.js`);
      return;
    }

    // Insert require line after the last require('./routes/...')
    const requirePattern = /const \w+Routes = require\('\.\/routes\/\w+Routes'\);/g;
    let lastRequireMatch;
    let match;
    while ((match = requirePattern.exec(appContent)) !== null) {
      lastRequireMatch = match;
    }

    if (lastRequireMatch) {
      const insertPos = lastRequireMatch.index + lastRequireMatch[0].length;
      appContent = appContent.slice(0, insertPos) + '\n' + requireLine + appContent.slice(insertPos);
    }

    // Insert app.use line before the error handling section (before notFoundHandler)
    const errorHandlerPattern = /\/\/ 404 Not Found handler\n/;
    const errorMatch = errorHandlerPattern.exec(appContent);

    if (errorMatch) {
      const insertPos = errorMatch.index;
      const routeComment = `// ${schema.entityName} management routes (protected)\n`;
      appContent = appContent.slice(0, insertPos) + routeComment + useLine + '\n\n' + appContent.slice(insertPos);
    }

    fs.writeFileSync(appPath, appContent, 'utf-8');
    logger.info(`Registered ${schema.entityName} routes in app.js`);
  }

  /**
   * Orchestrate full entity generation
   * Validates schema, generates all 7 files, writes to filesystem, registers routes
   * @param {Object} entitySchema - Entity schema definition
   * @returns {Object} Result with generated file paths and contents
   */
  generateEntity(entitySchema) {
    // 1. Validate schema
    this.validateSchema(entitySchema);

    // 2. Check for conflicts
    const conflicts = this.checkConflicts(entitySchema.entityName);
    if (conflicts.length > 0) {
      throw new AppError('Entity already exists', 409, { conflicts });
    }

    // 3. Generate all file contents
    const filePaths = this.getFilePaths(entitySchema.entityName);
    const files = {
      model: { path: filePaths.model, content: this.generateModel(entitySchema) },
      repository: { path: filePaths.repository, content: this.generateRepository(entitySchema) },
      service: { path: filePaths.service, content: this.generateService(entitySchema) },
      controller: { path: filePaths.controller, content: this.generateController(entitySchema) },
      routes: { path: filePaths.routes, content: this.generateRoutes(entitySchema) },
      validators: { path: filePaths.validators, content: this.generateValidators(entitySchema) },
    };

    // 4. Write files to filesystem
    try {
      for (const [key, file] of Object.entries(files)) {
        const dir = path.dirname(file.path);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(file.path, file.content, 'utf-8');
        logger.info(`Generated ${key}: ${file.path}`);
      }
    } catch (error) {
      logger.error('Failed to write generated files', { error: error.message });
      throw new AppError('Failed to write files', 500);
    }

    // 5. Register routes in app.js
    try {
      this.writeAppRegistration(entitySchema);
    } catch (error) {
      logger.error('Failed to register routes in app.js', { error: error.message });
      throw new AppError('Failed to register routes in app.js', 500);
    }

    // 6. Return result
    const result = Object.values(files).map(f => ({ path: f.path, content: f.content }));
    const { requireLine, useLine } = this.registerInApp(entitySchema);
    result.push({ path: filePaths.app, content: `${requireLine}\n${useLine}` });

    return {
      files: result,
      registered: true,
    };
  }
}

module.exports = new CodeGenerationService();
