/**
 * Preservation Tests — Property 2: Base Files, Components & Dashboard Unchanged
 *
 * **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7**
 *
 * These tests verify that the behavior of generateFrontendProject() that must
 * NOT change after the bugfix is preserved. They MUST PASS on the current
 * unfixed code.
 *
 * What we preserve:
 * - Base files (package.json, vite.config.js, main.jsx, App.css) are identical
 *   regardless of which entities are selected
 * - Auth pages (Login, Register) are identical regardless of entities
 * - Reusable components (Navbar, DataTable, FormField, Layout) are identical
 *   regardless of entities
 * - Dashboard route in App.jsx always has token verification
 * - Login/Register routes redirect to "/" when token exists
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { generateFrontendProject } from '../../generators/frontendCode.js';

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

/** Generates a valid entity schema with PascalCase name and 1-4 fields */
const entitySchemaArb = fc
  .stringMatching(/^[A-Z][a-z]{2,8}$/)
  .chain((name) =>
    fc
      .array(
        fc.record({
          name: fc.stringMatching(/^[a-z][a-zA-Z]{1,8}$/),
          type: fc.constantFrom('String', 'Number', 'Boolean', 'Date'),
          required: fc.boolean(),
        }),
        { minLength: 1, maxLength: 4 }
      )
      .map((fields) => ({ entityName: name, fields }))
  );

/** Generates a unique array of entity schemas (deduplicated by name) */
const uniqueEntitiesArb = fc
  .array(entitySchemaArb, { minLength: 1, maxLength: 5 })
  .map((entities) => {
    const seen = new Set();
    return entities.filter((e) => {
      if (seen.has(e.entityName)) return false;
      seen.add(e.entityName);
      return true;
    });
  })
  .filter((arr) => arr.length >= 1);

const config = { backendUrl: 'http://localhost:3000' };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Files that should be completely identical regardless of entities.
 * These generators don't take entities as input at all.
 */
const ENTITY_INDEPENDENT_FILES = [
  'package.json',
  'vite.config.js',
  'index.html',
  'src/main.jsx',
  'src/App.css',
  'src/services/api.js',
  'src/pages/Login.jsx',
  'src/pages/Login.css',
  'src/pages/Register.jsx',
  'src/pages/Register.css',
  'src/components/Navbar.jsx',
  'src/components/Navbar.css',
  'src/components/DataTable.jsx',
  'src/components/DataTable.css',
  'src/components/FormField.jsx',
  'src/components/FormField.css',
  'src/components/Layout.jsx',
  'src/components/Layout.css',
  'src/components/Sidebar.css',
  'src/pages/Dashboard.css',
];

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Preservation — Base files identical regardless of entities', () => {
  /**
   * **Validates: Requirements 3.6**
   *
   * PBT: For any two different sets of entities, all entity-independent files
   * must produce identical content.
   */
  it('PBT: entity-independent files are identical for any two entity sets', () => {
    fc.assert(
      fc.property(
        uniqueEntitiesArb,
        uniqueEntitiesArb,
        (entitiesA, entitiesB) => {
          const filesA = generateFrontendProject(entitiesA, config);
          const filesB = generateFrontendProject(entitiesB, config);

          for (const filePath of ENTITY_INDEPENDENT_FILES) {
            expect(filesA[filePath]).toBe(filesB[filePath]);
          }
        }
      ),
      { numRuns: 30 }
    );
  });
});

describe('Preservation — Auth pages identical regardless of entities', () => {
  /**
   * **Validates: Requirements 3.2**
   *
   * PBT: Login and Register pages must be identical for any entity set.
   */
  it('PBT: Login and Register pages are identical for any entity set', () => {
    const referenceFiles = generateFrontendProject([], config);

    fc.assert(
      fc.property(uniqueEntitiesArb, (entities) => {
        const files = generateFrontendProject(entities, config);

        expect(files['src/pages/Login.jsx']).toBe(referenceFiles['src/pages/Login.jsx']);
        expect(files['src/pages/Login.css']).toBe(referenceFiles['src/pages/Login.css']);
        expect(files['src/pages/Register.jsx']).toBe(referenceFiles['src/pages/Register.jsx']);
        expect(files['src/pages/Register.css']).toBe(referenceFiles['src/pages/Register.css']);
      }),
      { numRuns: 30 }
    );
  });
});

describe('Preservation — Reusable components identical regardless of entities', () => {
  /**
   * **Validates: Requirements 3.6**
   *
   * PBT: Navbar, DataTable, FormField, Layout are identical for any entity set.
   */
  it('PBT: Navbar, DataTable, FormField, Layout are identical for any entity set', () => {
    const referenceFiles = generateFrontendProject([], config);

    const componentFiles = [
      'src/components/Navbar.jsx',
      'src/components/Navbar.css',
      'src/components/DataTable.jsx',
      'src/components/DataTable.css',
      'src/components/FormField.jsx',
      'src/components/FormField.css',
      'src/components/Layout.jsx',
      'src/components/Layout.css',
    ];

    fc.assert(
      fc.property(uniqueEntitiesArb, (entities) => {
        const files = generateFrontendProject(entities, config);

        for (const filePath of componentFiles) {
          expect(files[filePath]).toBe(referenceFiles[filePath]);
        }
      }),
      { numRuns: 30 }
    );
  });
});

describe('Preservation — Dashboard route always has token verification', () => {
  /**
   * **Validates: Requirements 3.3, 3.4**
   *
   * PBT: For any set of entities, the generated App.jsx must contain
   * the Dashboard route with token verification pattern.
   */
  it('PBT: Dashboard route always includes token ? <Dashboard /> : <Navigate to="/login" />', () => {
    fc.assert(
      fc.property(uniqueEntitiesArb, (entities) => {
        const files = generateFrontendProject(entities, config);
        const appCode = files['src/App.jsx'];

        expect(appCode).toContain('token ? <Dashboard />');
        expect(appCode).toContain('<Navigate to="/login" />');
      }),
      { numRuns: 30 }
    );
  });

  /**
   * **Validates: Requirements 3.3, 3.4**
   *
   * Even with zero entities, Dashboard must be protected.
   */
  it('Dashboard route is protected even with zero entities', () => {
    const files = generateFrontendProject([], config);
    const appCode = files['src/App.jsx'];

    expect(appCode).toContain('token ? <Dashboard />');
    expect(appCode).toContain('<Navigate to="/login" />');
  });
});

describe('Preservation — Login/Register routes redirect when token exists', () => {
  /**
   * **Validates: Requirements 3.2**
   *
   * PBT: For any set of entities, Login and Register routes must redirect
   * to "/" when token exists.
   */
  it('PBT: Login route redirects to "/" when token exists', () => {
    fc.assert(
      fc.property(uniqueEntitiesArb, (entities) => {
        const files = generateFrontendProject(entities, config);
        const appCode = files['src/App.jsx'];

        // Login route pattern: token ? <Navigate to="/" /> : <Login />
        expect(appCode).toContain('token ? <Navigate to="/" />');
        expect(appCode).toContain('<Login />');
      }),
      { numRuns: 30 }
    );
  });

  /**
   * **Validates: Requirements 3.2**
   *
   * PBT: Register route also redirects when token exists.
   */
  it('PBT: Register route redirects to "/" when token exists', () => {
    fc.assert(
      fc.property(uniqueEntitiesArb, (entities) => {
        const files = generateFrontendProject(entities, config);
        const appCode = files['src/App.jsx'];

        // Register route pattern: token ? <Navigate to="/" /> : <Register />
        expect(appCode).toContain('<Register />');
        // Both login and register use the same redirect pattern
        const lines = appCode.split('\n');
        const registerLine = lines.find((l) => l.includes('Register') && l.includes('Route'));
        expect(registerLine).toContain('<Navigate to="/"');
      }),
      { numRuns: 30 }
    );
  });
});
