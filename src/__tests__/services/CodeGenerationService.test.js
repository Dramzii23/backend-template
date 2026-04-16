const fs = require('fs');
const path = require('path');
const CodeGenerationService = require('../../services/CodeGenerationService');

// Mock fs and logger to avoid actual file operations
jest.mock('fs');
jest.mock('../../config/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
}));

describe('CodeGenerationService', () => {
  const validSchema = {
    entityName: 'Product',
    fields: [
      {
        name: 'name',
        type: 'String',
        required: true,
        default: null,
        ref: null,
        validations: { minlength: 2, maxlength: 100, min: null, max: null, enum: null, match: null },
      },
      {
        name: 'price',
        type: 'Number',
        required: true,
        default: 0,
        ref: null,
        validations: { minlength: null, maxlength: null, min: 0, max: 999999, enum: null, match: null },
      },
      {
        name: 'category',
        type: 'String',
        required: false,
        default: 'general',
        ref: null,
        validations: { minlength: null, maxlength: null, min: null, max: null, enum: ['electronics', 'clothing', 'food', 'general'], match: null },
      },
      {
        name: 'owner',
        type: 'ObjectId',
        required: true,
        default: null,
        ref: 'User',
        validations: {},
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    fs.existsSync.mockReturnValue(false);
    fs.writeFileSync.mockImplementation(() => {});
    fs.mkdirSync.mockImplementation(() => {});
    fs.readFileSync.mockReturnValue(
      `const express = require('express');\n` +
      `const taskRoutes = require('./routes/taskRoutes');\n` +
      `const healthRoutes = require('./routes/healthRoutes');\n` +
      `const app = express();\n` +
      `app.use('/api/tasks', taskRoutes);\n` +
      `// 404 Not Found handler\n` +
      `app.use(notFoundHandler);\n`
    );
  });

  describe('toCamelCase', () => {
    it('should convert PascalCase to camelCase', () => {
      expect(CodeGenerationService.toCamelCase('Product')).toBe('product');
      expect(CodeGenerationService.toCamelCase('UserProfile')).toBe('userProfile');
      expect(CodeGenerationService.toCamelCase('A')).toBe('a');
    });
  });

  describe('toPlural', () => {
    it('should pluralize regular nouns', () => {
      expect(CodeGenerationService.toPlural('product')).toBe('products');
      expect(CodeGenerationService.toPlural('task')).toBe('tasks');
    });

    it('should handle nouns ending in s, x, z, ch, sh', () => {
      expect(CodeGenerationService.toPlural('bus')).toBe('buses');
      expect(CodeGenerationService.toPlural('box')).toBe('boxes');
      expect(CodeGenerationService.toPlural('match')).toBe('matches');
    });

    it('should handle nouns ending in consonant + y', () => {
      expect(CodeGenerationService.toPlural('category')).toBe('categories');
      expect(CodeGenerationService.toPlural('company')).toBe('companies');
    });

    it('should handle nouns ending in vowel + y', () => {
      expect(CodeGenerationService.toPlural('key')).toBe('keys');
      expect(CodeGenerationService.toPlural('day')).toBe('days');
    });
  });

  describe('getFilePaths', () => {
    it('should return correct file paths for an entity', () => {
      const paths = CodeGenerationService.getFilePaths('Product');
      expect(paths.model).toBe(path.join('src', 'models', 'Product.js'));
      expect(paths.repository).toBe(path.join('src', 'repositories', 'ProductRepository.js'));
      expect(paths.service).toBe(path.join('src', 'services', 'ProductService.js'));
      expect(paths.controller).toBe(path.join('src', 'controllers', 'ProductController.js'));
      expect(paths.routes).toBe(path.join('src', 'routes', 'productRoutes.js'));
      expect(paths.validators).toBe(path.join('src', 'validators', 'productSchemas.js'));
      expect(paths.app).toBe(path.join('src', 'app.js'));
    });
  });

  describe('checkConflicts', () => {
    it('should return empty array when no files exist', () => {
      fs.existsSync.mockReturnValue(false);
      const conflicts = CodeGenerationService.checkConflicts('Product');
      expect(conflicts).toEqual([]);
    });

    it('should return conflicting file paths', () => {
      fs.existsSync.mockImplementation((p) => {
        return p.includes('models') || p.includes('repositories');
      });
      const conflicts = CodeGenerationService.checkConflicts('Product');
      expect(conflicts).toHaveLength(2);
      expect(conflicts[0]).toContain('models');
      expect(conflicts[1]).toContain('repositories');
    });

    it('should not include app.js in conflicts', () => {
      fs.existsSync.mockReturnValue(true);
      const conflicts = CodeGenerationService.checkConflicts('Product');
      expect(conflicts.every(c => !c.endsWith('app.js'))).toBe(true);
    });
  });

  describe('validateSchema', () => {
    it('should accept a valid schema', () => {
      expect(() => CodeGenerationService.validateSchema(validSchema)).not.toThrow();
    });

    it('should reject missing entity name', () => {
      expect(() => CodeGenerationService.validateSchema({ fields: [{ name: 'a', type: 'String' }] }))
        .toThrow('Validation failed');
    });

    it('should reject non-PascalCase entity name', () => {
      expect(() => CodeGenerationService.validateSchema({ entityName: 'product', fields: [{ name: 'a', type: 'String' }] }))
        .toThrow('Validation failed');
    });

    it('should reject empty fields array', () => {
      expect(() => CodeGenerationService.validateSchema({ entityName: 'Product', fields: [] }))
        .toThrow('Validation failed');
    });

    it('should reject reserved field names', () => {
      expect(() => CodeGenerationService.validateSchema({
        entityName: 'Product',
        fields: [{ name: '_id', type: 'String' }],
      })).toThrow('Validation failed');
    });

    it('should reject ObjectId fields without ref', () => {
      expect(() => CodeGenerationService.validateSchema({
        entityName: 'Product',
        fields: [{ name: 'owner', type: 'ObjectId' }],
      })).toThrow('Validation failed');
    });

    it('should reject invalid field types', () => {
      expect(() => CodeGenerationService.validateSchema({
        entityName: 'Product',
        fields: [{ name: 'foo', type: 'Invalid' }],
      })).toThrow('Validation failed');
    });
  });

  describe('generateModel', () => {
    it('should generate a valid Mongoose model', () => {
      const content = CodeGenerationService.generateModel(validSchema);
      expect(content).toContain("const mongoose = require('mongoose');");
      expect(content).toContain('productSchema');
      expect(content).toContain("module.exports = mongoose.model('Product'");
      expect(content).toContain('timestamps: true');
    });

    it('should include field definitions with correct types', () => {
      const content = CodeGenerationService.generateModel(validSchema);
      expect(content).toContain('name: {');
      expect(content).toContain('type: String,');
      expect(content).toContain('type: Number,');
      expect(content).toContain('type: mongoose.Schema.Types.ObjectId,');
      expect(content).toContain("ref: 'User',");
    });

    it('should include validations', () => {
      const content = CodeGenerationService.generateModel(validSchema);
      expect(content).toContain('minlength:');
      expect(content).toContain('maxlength:');
      expect(content).toContain('min:');
      expect(content).toContain('max:');
      expect(content).toContain('enum:');
    });

    it('should include required fields', () => {
      const content = CodeGenerationService.generateModel(validSchema);
      expect(content).toContain("required: [true, 'name is required']");
    });

    it('should include default values', () => {
      const content = CodeGenerationService.generateModel(validSchema);
      expect(content).toContain('default: 0,');
      expect(content).toContain("default: 'general',");
    });
  });

  describe('generateRepository', () => {
    it('should generate a repository with CRUD methods', () => {
      const content = CodeGenerationService.generateRepository(validSchema);
      expect(content).toContain('class ProductRepository');
      expect(content).toContain('async create(data)');
      expect(content).toContain('async findById(id)');
      expect(content).toContain('async findAll(filters');
      expect(content).toContain('async update(id, updateData)');
      expect(content).toContain('async delete(id)');
      expect(content).toContain("require('../models/Product')");
      expect(content).toContain("require('../utils/AppError')");
    });
  });

  describe('generateService', () => {
    it('should generate a service with business logic methods', () => {
      const content = CodeGenerationService.generateService(validSchema);
      expect(content).toContain('class ProductService');
      expect(content).toContain('async create(data)');
      expect(content).toContain('async getAll(filters');
      expect(content).toContain('async getById(id)');
      expect(content).toContain('async update(id, data)');
      expect(content).toContain('async delete(id)');
      expect(content).toContain("require('../repositories/ProductRepository')");
    });
  });

  describe('generateController', () => {
    it('should generate a controller with HTTP handlers', () => {
      const content = CodeGenerationService.generateController(validSchema);
      expect(content).toContain('class ProductController');
      expect(content).toContain('async create(req, res, next)');
      expect(content).toContain('async getAll(req, res, next)');
      expect(content).toContain('async getById(req, res, next)');
      expect(content).toContain('async update(req, res, next)');
      expect(content).toContain('async delete(req, res, next)');
      expect(content).toContain("require('../services/ProductService')");
      expect(content).toContain('sendSuccess');
    });
  });

  describe('generateRoutes', () => {
    it('should generate Express routes with auth and validation', () => {
      const content = CodeGenerationService.generateRoutes(validSchema);
      expect(content).toContain("require('../controllers/ProductController')");
      expect(content).toContain('authMiddleware');
      expect(content).toContain('validateRequest');
      expect(content).toContain('validateParams');
      expect(content).toContain('createProductSchema');
      expect(content).toContain('updateProductSchema');
      expect(content).toContain('productIdSchema');
      expect(content).toContain("router.post(");
      expect(content).toContain("router.get(");
      expect(content).toContain("router.put(");
      expect(content).toContain("router.delete(");
    });
  });

  describe('generateValidators', () => {
    it('should generate Joi validation schemas', () => {
      const content = CodeGenerationService.generateValidators(validSchema);
      expect(content).toContain("const Joi = require('joi');");
      expect(content).toContain('createProductSchema');
      expect(content).toContain('updateProductSchema');
      expect(content).toContain('productIdSchema');
    });

    it('should include field-specific validations', () => {
      const content = CodeGenerationService.generateValidators(validSchema);
      expect(content).toContain('Joi.string()');
      expect(content).toContain('Joi.number()');
      expect(content).toContain('.min(2)');
      expect(content).toContain('.max(100)');
      expect(content).toContain('.min(0)');
      expect(content).toContain('.max(999999)');
      expect(content).toContain(".valid('electronics', 'clothing', 'food', 'general')");
    });

    it('should mark required fields in create schema', () => {
      const content = CodeGenerationService.generateValidators(validSchema);
      // name is required
      expect(content).toContain('.required()');
    });
  });

  describe('registerInApp', () => {
    it('should return correct require and use lines', () => {
      const { requireLine, useLine } = CodeGenerationService.registerInApp(validSchema);
      expect(requireLine).toBe("const productRoutes = require('./routes/productRoutes');");
      expect(useLine).toBe("app.use('/api/products', productRoutes);");
    });
  });

  describe('generateEntity', () => {
    it('should generate all 7 files and register routes', () => {
      const result = CodeGenerationService.generateEntity(validSchema);
      expect(result.files).toHaveLength(7);
      expect(result.registered).toBe(true);

      const filePaths = result.files.map(f => f.path);
      expect(filePaths).toContain(path.join('src', 'models', 'Product.js'));
      expect(filePaths).toContain(path.join('src', 'repositories', 'ProductRepository.js'));
      expect(filePaths).toContain(path.join('src', 'services', 'ProductService.js'));
      expect(filePaths).toContain(path.join('src', 'controllers', 'ProductController.js'));
      expect(filePaths).toContain(path.join('src', 'routes', 'productRoutes.js'));
      expect(filePaths).toContain(path.join('src', 'validators', 'productSchemas.js'));
      expect(filePaths).toContain(path.join('src', 'app.js'));
    });

    it('should throw 409 when conflicts exist', () => {
      fs.existsSync.mockReturnValue(true);
      expect(() => CodeGenerationService.generateEntity(validSchema)).toThrow('Entity already exists');
    });

    it('should throw 400 for invalid schema', () => {
      expect(() => CodeGenerationService.generateEntity({ entityName: 'bad', fields: [] })).toThrow('Validation failed');
    });
  });
});
