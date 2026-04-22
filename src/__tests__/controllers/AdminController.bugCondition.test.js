/**
 * Bug Condition Exploration Test — Sub-bug 1: Campos vacíos
 *
 * Validates: Requirements 1.1, 1.2, 1.3, 1.4
 *
 * This test demonstrates that getEntities() only returns entity names (strings)
 * without field/schema information. It is EXPECTED TO FAIL on unfixed code.
 *
 * The bug: GET /api/admin/entities returns { entities: ['Product', 'Task', 'User'] }
 * instead of objects with { name, fields } structure.
 */

const fc = require('fast-check');
const express = require('express');
const request = require('supertest');
const fs = require('fs');

// Mock fs so we control what readdirSync returns
jest.mock('fs', () => {
  const actual = jest.requireActual('fs');
  return {
    ...actual,
    readdirSync: jest.fn(),
  };
});

const AdminController = require('../../controllers/AdminController');

function createTestApp() {
  const app = express();
  app.use(express.json());
  const adminRouter = express.Router();
  adminRouter.get('/entities', (req, res, next) =>
    AdminController.getEntities(req, res, next)
  );
  app.use('/api/admin', adminRouter);
  app.use((err, req, res, next) => {
    res.status(500).json({ success: false, message: err.message });
  });
  return app;
}

describe('Bug Condition — getEntities() returns field information', () => {
  let app;

  beforeEach(() => {
    app = createTestApp();
    jest.clearAllMocks();
  });

  /**
   * **Validates: Requirements 1.1, 2.1**
   *
   * Property: For any set of model filenames, getEntities() should return
   * entities as objects with { name, fields } — not plain strings.
   *
   * This WILL FAIL on unfixed code because getEntities() returns strings.
   */
  it('should return entities as objects with name and fields (not plain strings)', async () => {
    fs.readdirSync.mockReturnValue(['Product.js', 'Task.js']);

    const res = await request(app).get('/api/admin/entities');

    expect(res.status).toBe(200);

    const entities = res.body.data.entities;
    expect(Array.isArray(entities)).toBe(true);
    expect(entities.length).toBeGreaterThan(0);

    // Each entity should be an object with name and fields — NOT a plain string
    for (const entity of entities) {
      expect(typeof entity).toBe('object');
      expect(entity).toHaveProperty('name');
      expect(entity).toHaveProperty('fields');
      expect(Array.isArray(entity.fields)).toBe(true);
    }
  });

  /**
   * **Validates: Requirements 1.1, 2.1, 2.4**
   *
   * Property: For any entity returned by getEntities(), each field object
   * should contain at least name (string) and type (string).
   *
   * This WILL FAIL on unfixed code because entities have no fields at all.
   */
  it('should return field objects with name and type for each entity', async () => {
    fs.readdirSync.mockReturnValue(['Product.js']);

    const res = await request(app).get('/api/admin/entities');

    const entities = res.body.data.entities;
    expect(entities.length).toBeGreaterThan(0);

    const entity = entities[0];
    expect(typeof entity).toBe('object');
    expect(entity.fields).toBeDefined();
    expect(entity.fields.length).toBeGreaterThan(0);

    for (const field of entity.fields) {
      expect(typeof field.name).toBe('string');
      expect(field.name.length).toBeGreaterThan(0);
      expect(typeof field.type).toBe('string');
      expect(['String', 'Number', 'Boolean', 'Date', 'ObjectId']).toContain(field.type);
    }
  });

  /**
   * **Validates: Requirements 1.1, 2.1**
   *
   * Property-based test: For any generated list of model filenames,
   * getEntities() should never return plain strings — always objects.
   *
   * This WILL FAIL on unfixed code.
   */
  it('PBT: for any model filenames, entities should be objects not strings', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.stringMatching(/^[A-Z][a-zA-Z]{1,15}$/),
          { minLength: 1, maxLength: 5 }
        ),
        async (entityNames) => {
          const filenames = entityNames.map((n) => `${n}.js`);
          fs.readdirSync.mockReturnValue(filenames);

          const res = await request(app).get('/api/admin/entities');
          const entities = res.body.data.entities;

          // Every entity must be an object, not a string
          for (const entity of entities) {
            expect(typeof entity).not.toBe('string');
            expect(typeof entity).toBe('object');
            expect(entity).toHaveProperty('name');
            expect(entity).toHaveProperty('fields');
          }
        }
      ),
      { numRuns: 20 }
    );
  });
});
