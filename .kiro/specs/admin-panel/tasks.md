# Implementation Plan: Admin Panel

## Overview

Build the full Admin Panel feature set: backend admin endpoints (route introspection, code generation, entity listing), frontend Zustand stores and Axios service layer, and all page implementations (Dashboard, Entity Generator, API Explorer, Connection Manager, Docker Exporter, Apps Manager). Each task builds incrementally, wiring components together as they are completed. Property-based tests use fast-check to validate correctness properties from the design document.

## Tasks

- [x] 1. Set up backend admin infrastructure
  - [x] 1.1 Create RouteIntrospectionService
    - Create `src/services/RouteIntrospectionService.js`
    - Implement `getRegisteredRoutes(app)` that traverses `app._router.stack` to extract all registered Express routes
    - Return array of objects with `method`, `path`, `middlewares` (names), and `resource` (grouped by first segment after `/api/`)
    - _Requirements: 10.1_

  - [x] 1.2 Create CodeGenerationService
    - Create `src/services/CodeGenerationService.js`
    - Implement template-based code generation methods: `generateModel`, `generateRepository`, `generateService`, `generateController`, `generateRoutes`, `generateValidators`, `registerInApp`
    - Follow existing Task patterns (Model, Repository, Service, Controller, Routes, Validators) as templates
    - Implement `generateEntity(entitySchema)` orchestrator that validates schema, generates all 7 files, writes to filesystem, and registers routes in `src/app.js`
    - Implement `checkConflicts(entityName)` to detect existing files and return conflict list
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 10.2_

  - [x] 1.3 Create AdminController and admin routes
    - Create `src/controllers/AdminController.js` with handlers: `getRoutes`, `generateEntity`, `getEntities`
    - Create `src/routes/adminRoutes.js` with Express router for `GET /routes`, `POST /generate-entity`, `GET /entities`
    - Register admin routes in `src/app.js` as `app.use('/api/admin', adminRoutes)` before the 404 handler
    - `getEntities` reads filenames from `src/models/` directory to list registered entities
    - `generateEntity` returns 409 with conflict paths if entity files already exist (via `checkConflicts`)
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_

- [x] 2. Checkpoint - Verify backend admin endpoints
  - Ensure all tests pass, ask the user if questions arise.

- [x] 3. Set up frontend infrastructure
  - [x] 3.1 Create Axios service layer
    - Create `admin-panel/src/services/adminApi.js` with Axios instance
    - Configure dynamic `baseURL` from localStorage (`backendUrl` key, default `http://localhost:3000`)
    - Add request interceptor for JWT token from localStorage
    - Add response interceptor for timeout (ECONNABORTED), network errors, and server errors
    - _Requirements: 1.5, 4.6_

  - [x] 3.2 Create Zustand stores
    - Create `admin-panel/src/stores/healthStore.js` with state: `status`, `uptime`, `mongoStatus`, `serverTime`, `backendUrl`, `entityCount`, `endpointCount`, `appCount`; actions: `checkHealth`, `setBackendUrl`, `startPolling`, `stopPolling`
    - Create `admin-panel/src/stores/entityStore.js` with state: `schema`, `preview`, `generating`, `existingEntities`; actions: `setEntityName`, `addField`, `updateField`, `removeField`, `generatePreview`, `confirmGeneration`, `loadEntities`
    - Create `admin-panel/src/stores/apiStore.js` with state: `routes`, `selectedRoute`, `request`, `response`, `jwtToken`, `loading`; actions: `loadRoutes`, `selectRoute`, `updateRequest`, `sendRequest`, `setJwtToken`
    - Create `admin-panel/src/stores/connectionStore.js` with state: `connections`, `currentConnection`; actions: `createConnection`, `generateClientCode`, `downloadZip`
    - Create `admin-panel/src/stores/dockerStore.js` with state: `mode`, `frontendConfig`, `preview`; actions: `setMode`, `setFrontendConfig`, `generatePreview`, `exportZip`
    - Create `admin-panel/src/stores/appsStore.js` with state: `apps`, `selectedApp`; actions: `loadApps`, `saveApp`, `deleteApp`, `exportApp`, `importApp`, `selectApp`; persist apps in localStorage
    - _Requirements: 1.1, 1.2, 1.5, 1.6, 2.1, 4.1, 4.6, 8.2, 8.3_

  - [x] 3.3 Install JSZip and fast-check dependencies
    - Add `jszip` to admin-panel dependencies
    - Add `fast-check` and `vitest` to admin-panel devDependencies
    - _Requirements: 5.7, 6.4_

- [x] 4. Implement Dashboard page with health monitoring
  - [x] 4.1 Implement Dashboard with live health check and statistics
    - Update `admin-panel/src/pages/Dashboard.jsx` to use `healthStore`
    - On mount, call `checkHealth()` and `startPolling()` (30-second interval); on unmount, call `stopPolling()`
    - Display connection status (online/offline) with visual indicator, uptime, MongoDB status, server timestamp
    - Show "Offline" status with red indicator and "Retry" button when health check fails or times out after 5 seconds
    - Display summary statistics: entity count, endpoint count, saved apps count
    - Add backend URL settings input that persists to localStorage via `setBackendUrl`
    - Quick action buttons navigate to respective pages
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 5. Implement Entity Generator with schema form and code generation
  - [x] 5.1 Create SchemaForm and FieldEditor components
    - Create `admin-panel/src/components/SchemaForm.jsx` with entity name input (PascalCase validation) and dynamic field list
    - Create `admin-panel/src/components/FieldEditor.jsx` with inputs for: field name (camelCase validation, reject reserved names), data type selector (String, Number, Boolean, Date, ObjectId, Array), required toggle, default value, and validation constraints (minlength, maxlength, min, max, enum values, regex pattern)
    - When ObjectId type is selected, show reference model selector populated from `entityStore.existingEntities`
    - Timestamps (createdAt, updatedAt) are included automatically without user input
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [ ]* 5.2 Write property test for PascalCase entity name validation
    - **Property 1: PascalCase Entity Name Validation**
    - **Validates: Requirements 2.4**

  - [ ]* 5.3 Write property test for camelCase field name validation
    - **Property 2: camelCase Field Name Validation**
    - **Validates: Requirements 2.5**

  - [x] 5.4 Create CodePreview component and wire Entity Generator page
    - Create `admin-panel/src/components/CodePreview.jsx` with tabbed read-only preview of all 7 generated files
    - Update `admin-panel/src/pages/EntityGenerator.jsx` to compose SchemaForm, FieldEditor, and CodePreview
    - Wire to `entityStore`: load existing entities on mount, generate preview on "Preview" click, confirm generation on "Generate" click
    - Show overwrite warning dialog if entity files already exist (409 conflict from backend)
    - _Requirements: 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [ ]* 5.5 Write property test for entity code generation completeness
    - **Property 3: Entity Code Generation Completeness**
    - **Validates: Requirements 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7**

  - [ ]* 5.6 Write property test for generated model preserving schema definition
    - **Property 4: Generated Model Preserves Schema Definition**
    - **Validates: Requirements 2.6, 3.1**

  - [ ]* 5.7 Write property test for generated Joi validators matching schema constraints
    - **Property 5: Generated Joi Validators Match Schema Constraints**
    - **Validates: Requirements 3.6**

- [x] 6. Checkpoint - Verify entity generation flow
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement API Explorer
  - [x] 7.1 Create RouteList, RequestBuilder, and ResponseViewer components
    - Create `admin-panel/src/components/RouteList.jsx` displaying routes grouped by resource, showing HTTP method, path, auth requirement, and expected body schema
    - Create `admin-panel/src/components/RequestBuilder.jsx` with editable fields for URL params, query params, headers (including Authorization), and JSON body editor
    - Create `admin-panel/src/components/ResponseViewer.jsx` displaying response status code, headers, formatted JSON body, response time in ms, and syntax-highlighted error responses for status >= 400
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 7.2 Wire API Explorer page
    - Update `admin-panel/src/pages/APIExplorer.jsx` to compose RouteList, RequestBuilder, ResponseViewer
    - Wire to `apiStore`: load routes on mount, select route populates request builder, send request displays response
    - Auto-populate Authorization header with stored JWT token for protected endpoints
    - New entities appear in route listing after refresh
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 7.3 Write property test for route grouping by resource
    - **Property 6: Route Grouping by Resource**
    - **Validates: Requirements 4.1**

- [x] 8. Implement Connection Manager with client code generation
  - [x] 8.1 Create client code generators
    - Create `admin-panel/src/generators/clientCode.js` with functions: `generateReactCode`, `generateVueCode`, `generateAngularCode`, `generateSvelteCode`, `generateVanillaCode`
    - Each generator produces: API service module with Axios HTTP methods per endpoint, auth helper module (login, register, logout, token management), TypeScript type definitions, and environment config file with backend URL placeholder
    - React: custom hooks (useAuth, useApi) with useState/useEffect
    - Vue: composables (useAuth, useApi) with Composition API
    - Angular: injectable services (AuthService, ApiService) with DI
    - Svelte: stores and service modules
    - Vanilla JS: plain modules with fetch/Axios wrappers
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 5.6_

  - [x] 8.2 Create ConnectionForm, CodePreviewPanel, and wire Connection Manager page
    - Create `admin-panel/src/components/ConnectionForm.jsx` with inputs for: project name, framework selector (React, Vue, Angular, Svelte, Vanilla JS), backend URL, output directory
    - Create `admin-panel/src/components/CodePreviewPanel.jsx` to preview generated client code files
    - Update `admin-panel/src/pages/ConnectionManager.jsx` to compose ConnectionForm and CodePreviewPanel
    - Wire to `connectionStore`: create connection, generate code, preview, and download as ZIP using JSZip
    - Show warning if backend URL is unreachable but allow code generation to proceed
    - _Requirements: 5.1, 5.2, 5.7, 5.8_

  - [ ]* 8.3 Write property test for client code generation per framework
    - **Property 7: Client Code Generation Per Framework**
    - **Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.6**

- [x] 9. Implement Docker Exporter
  - [x] 9.1 Create Docker config generators
    - Create `admin-panel/src/generators/dockerConfig.js` with functions: `generateBackendOnly(envVars)` and `generateFullStack(envVars, frontendConfig)`
    - Backend-only: Dockerfile (multi-stage build matching existing template), docker-compose.yml with 2 services (backend + MongoDB) with health checks/volumes/networks, .env.example with all 8 env var placeholders (PORT, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN, LOG_LEVEL, RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS)
    - Full-stack: docker-compose.yml with 3 services (MongoDB, backend, frontend) with dependency ordering, frontend Dockerfile with multi-stage build (Node.js build + Nginx serve), nginx.conf with proxy_pass for `/api` to backend service
    - _Requirements: 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4_

  - [x] 9.2 Create DockerModeSelector, DockerPreview, and DockerExporter page
    - Create `admin-panel/src/components/DockerModeSelector.jsx` with "Backend Only" and "Frontend + Backend" mode selection
    - Create `admin-panel/src/components/DockerPreview.jsx` with read-only preview of generated Dockerfile and docker-compose.yml
    - Create `admin-panel/src/pages/DockerExporter.jsx` composing DockerModeSelector and DockerPreview
    - Full-stack mode prompts for frontend framework, project directory, and build command
    - Wire to `dockerStore`: set mode, generate preview, export as ZIP using JSZip
    - _Requirements: 6.1, 6.2, 6.4, 6.5, 7.1, 7.2, 7.5_

  - [ ]* 9.3 Write property test for backend-only Docker configuration
    - **Property 8: Backend-Only Docker Configuration Correctness**
    - **Validates: Requirements 6.1, 6.2, 6.3**

  - [ ]* 9.4 Write property test for full-stack Docker configuration
    - **Property 9: Full-Stack Docker Configuration Correctness**
    - **Validates: Requirements 7.2, 7.3, 7.4**

- [x] 10. Implement Apps Manager
  - [x] 10.1 Create AppList, AppDetail, and AppsManager page
    - Create `admin-panel/src/components/AppList.jsx` displaying saved apps sorted by creation date (newest first), showing app name, creation date, entity count, connection count, with Delete and Export actions
    - Create `admin-panel/src/components/AppDetail.jsx` displaying full app details: entities with field definitions, connections with framework type, Docker config
    - Create `admin-panel/src/pages/AppsManager.jsx` composing AppList and AppDetail
    - Wire to `appsStore`: load apps from localStorage on mount, save/delete/export/import apps
    - Delete requires confirmation dialog before removing from localStorage
    - Export generates JSON file download; Import validates JSON structure before adding
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7_

  - [ ]* 10.2 Write property test for app localStorage round-trip
    - **Property 10: App Entry localStorage Round-Trip**
    - **Validates: Requirements 8.2**

  - [ ]* 10.3 Write property test for app export/import round-trip
    - **Property 11: App Export/Import Round-Trip**
    - **Validates: Requirements 8.6, 8.7**

  - [ ]* 10.4 Write property test for apps sorted by creation date
    - **Property 12: Apps Sorted by Creation Date**
    - **Validates: Requirements 8.3**

- [x] 11. Checkpoint - Verify all pages functional
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Update navigation and routing
  - [x] 12.1 Add DockerExporter and AppsManager to Sidebar and Router
    - Update `admin-panel/src/components/Sidebar.jsx` to add nav items for Docker Export (`/docker`, icon 🐳) and Apps (`/apps`, icon 📦)
    - Update `admin-panel/src/App.jsx` to import DockerExporter and AppsManager pages and add `<Route path="/docker">` and `<Route path="/apps">` entries
    - Ensure active nav item highlighting works for all 6 routes
    - Display app title "Backend Template Admin" and version in Navbar (already present, verify)
    - Add loading indicators for async operations across all pages
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [ ]* 12.2 Write property test for active navigation matching route
    - **Property 13: Active Navigation Matches Route**
    - **Validates: Requirements 9.2**

- [x] 13. Create ZIP export utility and integrate save-to-apps prompts
  - [x] 13.1 Create ZIP export utility
    - Create `admin-panel/src/utils/zipExport.js` with `createZip(files)` and `downloadBlob(blob, filename)` functions using JSZip
    - Integrate into ConnectionManager (download client code ZIP), DockerExporter (download Docker config ZIP)
    - _Requirements: 5.7, 6.4, 7.5_

  - [x] 13.2 Integrate save-to-apps prompts
    - After entity generation, connection creation, or Docker export, prompt user to save as named app entry via `appsStore.saveApp`
    - _Requirements: 8.1_

- [x] 14. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties using fast-check
- Unit tests validate specific examples and edge cases
- The backend follows the existing layered architecture pattern (Task model/repo/service/controller/routes)
- Frontend code generators and Docker generators run entirely client-side
- JSZip is used for all ZIP packaging (client code downloads, Docker exports)
