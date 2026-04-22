const express = require('express');
const request = require('supertest');
const fs = require('fs');
const path = require('path');

// Mock fs for getEntities tests
jest.mock('fs', () => {
  const actual = jest.requireActual('fs');
  return {
    ...actual,
    readdirSync: jest.fn(),
  };
});

// Mock CodeGenerationService
jest.mock('../../services/CodeGenerationService', () => ({
  checkConflicts: jest.fn(),
  generateEntity: jest.fn(),
}));

const AdminController = require('../../controllers/AdminController');
const CodeGenerationService = require('../../services/CodeGenerationService');
const { errorHandler } = require('../../middleware/errorHandler');

/**
 * Helper to create a minimal Express app with admin routes for testing
 */
function createTestApp() {
  const app = express();
  app.use(express.json());

  // Mount a few routes so introspection has something to find
  const authRouter = express.Router();
  authRouter.post('/login', (req, res) => res.json({}));
  app.use('/api/auth', authRouter);

  const taskRouter = express.Router();
  taskRouter.get('/', (req, res) => res.json([]));
  app.use('/api/tasks', taskRouter);

  // Mount admin routes
  const adminRouter = express.Router();
  adminRouter.get('/routes', (req, res, next) => AdminController.getRoutes(req, res, next));
  adminRouter.post('/generate-entity', (req, res, next) => AdminController.generateEntity(req, res, next));
  adminRouter.get('/entities', (req, res, next) => AdminController.getEntities(req, res, next));
  app.use('/api/admin', adminRouter);

  app.use(errorHandler);

  return app;
}

describe('AdminController', () => {
  let app;

  beforeEach(() => {
    app = createTestApp();
    jest.clearAllMocks();
  });

  describe('GET /api/admin/routes', () => {
    it('should return registered routes with success response', async () => {
      const res = await request(app).get('/api/admin/routes');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.routes).toBeDefined();
      expect(Array.isArray(res.body.data.routes)).toBe(true);
    });

    it('should include routes from mounted sub-routers', async () => {
      const res = await request(app).get('/api/admin/routes');

      const paths = res.body.data.routes.map(r => r.path);
      expect(paths).toEqual(expect.arrayContaining([
        expect.stringContaining('/api/auth'),
        expect.stringContaining('/api/tasks'),
      ]));
    });
  });

  describe('GET /api/admin/entities', () => {
    it('should return entity names from models directory', async () => {
      fs.readdirSync.mockReturnValue(['User.js', 'Task.js', 'Product.js']);

      const res = await request(app).get('/api/admin/entities');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const entityNames = res.body.data.entities.map(e => e.name);
      expect(entityNames).toEqual(['User', 'Task', 'Product']);
      // Each entity should be an object with name and fields
      for (const entity of res.body.data.entities) {
        expect(entity).toHaveProperty('name');
        expect(entity).toHaveProperty('fields');
        expect(Array.isArray(entity.fields)).toBe(true);
      }
    }, 15000);

    it('should exclude index files', async () => {
      fs.readdirSync.mockReturnValue(['User.js', 'index.js', 'Task.js']);

      const res = await request(app).get('/api/admin/entities');

      const entityNames = res.body.data.entities.map(e => e.name);
      expect(entityNames).toEqual(['User', 'Task']);
    }, 15000);

    it('should only include .js files', async () => {
      fs.readdirSync.mockReturnValue(['User.js', 'README.md', '.gitkeep', 'Task.js']);

      const res = await request(app).get('/api/admin/entities');

      const entityNames = res.body.data.entities.map(e => e.name);
      expect(entityNames).toEqual(['User', 'Task']);
    }, 15000);

    it('should return empty array when no models exist', async () => {
      fs.readdirSync.mockReturnValue([]);

      const res = await request(app).get('/api/admin/entities');

      expect(res.body.data.entities).toEqual([]);
    }, 15000);
  });

  describe('POST /api/admin/generate-entity', () => {
    const validSchema = {
      entityName: 'Product',
      fields: [
        { name: 'name', type: 'String', required: true },
        { name: 'price', type: 'Number', required: true },
      ],
    };

    it('should return 409 when entity files already exist', async () => {
      CodeGenerationService.checkConflicts.mockReturnValue([
        'src/models/Product.js',
        'src/services/ProductService.js',
      ]);

      const res = await request(app)
        .post('/api/admin/generate-entity')
        .send(validSchema);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.details.conflicts).toHaveLength(2);
    });

    it('should generate entity and return 201 on success', async () => {
      CodeGenerationService.checkConflicts.mockReturnValue([]);
      CodeGenerationService.generateEntity.mockReturnValue({
        files: [{ path: 'src/models/Product.js', content: '...' }],
        registered: true,
      });

      const res = await request(app)
        .post('/api/admin/generate-entity')
        .send(validSchema);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.registered).toBe(true);
      expect(CodeGenerationService.generateEntity).toHaveBeenCalledWith(validSchema);
    });

    it('should pass through validation errors from CodeGenerationService', async () => {
      CodeGenerationService.checkConflicts.mockReturnValue([]);
      const AppError = require('../../utils/AppError');
      CodeGenerationService.generateEntity.mockImplementation(() => {
        throw new AppError('Validation failed', 400, [{ field: 'entityName', message: 'Entity name is required' }]);
      });

      const res = await request(app)
        .post('/api/admin/generate-entity')
        .send({ fields: [] });

      expect(res.status).toBe(400);
    });
  });
});
