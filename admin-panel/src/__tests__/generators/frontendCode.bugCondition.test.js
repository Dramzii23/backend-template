/**
 * Bug Condition Exploration Test — Sub-bug 2: Rutas sin auth
 *
 * Validates: Requirements 1.5, 1.6, 2.5, 2.6
 *
 * This test demonstrates that generateApp() generates entity routes WITHOUT
 * auth protection (token verification). It is EXPECTED TO FAIL on unfixed code.
 *
 * The bug: Entity routes are generated as:
 *   <Route path="/products" element={<ProductList />} />
 * instead of:
 *   <Route path="/products" element={token ? <ProductList /> : <Navigate to="/login" />} />
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { generateFrontendProject } from '../../generators/frontendCode.js';

/**
 * Helper: extract the App.jsx content from generated files
 */
function getGeneratedApp(entities) {
  const files = generateFrontendProject(entities, { backendUrl: 'http://localhost:3000' });
  return files['src/App.jsx'];
}

/**
 * Arbitrary: generates valid entity schemas with at least one field
 */
const entitySchemaArb = fc
  .stringMatching(/^[A-Z][a-z]{2,10}$/)
  .chain((name) =>
    fc
      .array(
        fc.record({
          name: fc.stringMatching(/^[a-z][a-zA-Z]{1,10}$/),
          type: fc.constantFrom('String', 'Number', 'Boolean', 'Date'),
          required: fc.boolean(),
        }),
        { minLength: 1, maxLength: 4 }
      )
      .map((fields) => ({ entityName: name, fields }))
  );

describe('Bug Condition — Entity routes must be protected by auth', () => {
  /**
   * **Validates: Requirements 1.5, 2.5**
   *
   * For a concrete example: Product entity routes should include token
   * verification pattern. This WILL FAIL on unfixed code.
   */
  it('should wrap Product entity routes with token verification', () => {
    const entities = [
      {
        entityName: 'Product',
        fields: [
          { name: 'name', type: 'String', required: true },
          { name: 'price', type: 'Number', required: false },
        ],
      },
    ];

    const appCode = getGeneratedApp(entities);

    // The ProductList route should include token check
    // Expected pattern: token ? <ProductList /> : <Navigate to="/login" />
    expect(appCode).toContain('token ? <ProductList />');
    expect(appCode).toContain('token ? <ProductForm />');
    expect(appCode).toContain('token ? <ProductDetail />');
  });

  /**
   * **Validates: Requirements 1.5, 2.5, 2.6**
   *
   * For multiple entities, ALL entity routes should be protected.
   * This WILL FAIL on unfixed code.
   */
  it('should wrap all entity routes with token verification for multiple entities', () => {
    const entities = [
      {
        entityName: 'Product',
        fields: [{ name: 'name', type: 'String', required: true }],
      },
      {
        entityName: 'Task',
        fields: [{ name: 'title', type: 'String', required: true }],
      },
    ];

    const appCode = getGeneratedApp(entities);

    // Every entity component should be wrapped with token check
    for (const entity of entities) {
      const name = entity.entityName;
      expect(appCode).toContain(`token ? <${name}List />`);
      expect(appCode).toContain(`token ? <${name}Form />`);
      expect(appCode).toContain(`token ? <${name}Detail />`);
    }
  });

  /**
   * **Validates: Requirements 1.5, 2.5**
   *
   * Property-based test: For ANY set of entities, ALL generated entity routes
   * must include the token verification pattern.
   *
   * This WILL FAIL on unfixed code because generateApp() generates routes
   * without token checks.
   */
  it('PBT: for any entities, all routes must include token verification', () => {
    fc.assert(
      fc.property(
        fc.array(entitySchemaArb, { minLength: 1, maxLength: 4 }),
        (entities) => {
          // Deduplicate entity names
          const seen = new Set();
          const uniqueEntities = entities.filter((e) => {
            if (seen.has(e.entityName)) return false;
            seen.add(e.entityName);
            return true;
          });

          const appCode = getGeneratedApp(uniqueEntities);

          for (const entity of uniqueEntities) {
            const name = entity.entityName;
            // Each entity route component must be wrapped with token check
            const listPattern = `token ? <${name}List />`;
            const formPattern = `token ? <${name}Form />`;
            const detailPattern = `token ? <${name}Detail />`;

            expect(appCode).toContain(listPattern);
            expect(appCode).toContain(formPattern);
            expect(appCode).toContain(detailPattern);
          }
        }
      ),
      { numRuns: 30 }
    );
  });

  /**
   * **Validates: Requirements 1.5, 2.5**
   *
   * Verify that entity routes include Navigate to="/login" redirect
   * when token is not present. This WILL FAIL on unfixed code.
   */
  it('should redirect to /login when token is absent for entity routes', () => {
    const entities = [
      {
        entityName: 'Product',
        fields: [{ name: 'name', type: 'String', required: true }],
      },
    ];

    const appCode = getGeneratedApp(entities);

    // Entity routes should have the Navigate redirect pattern
    // Pattern: token ? <ProductList /> : <Navigate to="/login" />
    const routeLines = appCode.split('\n').filter(
      (line) => line.includes('ProductList') || line.includes('ProductForm') || line.includes('ProductDetail')
    );

    for (const line of routeLines) {
      if (line.includes('import')) continue; // skip import lines
      expect(line).toContain('<Navigate to="/login"');
    }
  });
});
