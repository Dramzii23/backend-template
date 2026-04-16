# Implementation Plan: Frontend Generator

## Overview

Implement the Frontend Generator feature as a new page in the admin panel that generates a complete React/Vite frontend project from selected entity schemas. Follows the same patterns as DockerExporter (store + generator + CodePreviewPanel + zipExport + save-to-apps). All changes are additive — no existing functionality is modified except adding a nav item to Sidebar.jsx and a route to App.jsx.

## Tasks

- [x] 1. Create the frontendCode.js generator module
  - [x] 1.1 Create `admin-panel/src/generators/frontendCode.js` with the `generateFrontendProject(entitySchemas, config)` export
    - Implement helper functions: `toPlural()`, `toCamelCase()`, `toKebabCase()` (reuse logic from entityStore.js)
    - Implement `generatePackageJson()` — include react, react-dom, react-router-dom, axios in dependencies; vite and @vitejs/plugin-react in devDependencies
    - Implement `generateViteConfig(backendUrl)` — proxy `/api` to backendUrl, output to `dist/`
    - Implement `generateIndexHtml()` — Vite entry point with `<div id="root">`
    - Implement `generateMain()` — ReactDOM.createRoot with BrowserRouter
    - Implement `generateApp(entities)` — route definitions for login, register, dashboard, and per-entity list/create/edit/detail routes
    - Implement `generateAppCss()` — global reset and base styles
    - Implement `generateApiService(backendUrl)` — Axios instance with baseURL and JWT interceptor from localStorage
    - Implement `generateLoginPage()` — email/password form, POST /api/auth/login, store token, redirect on success, show error on failure
    - Implement `generateRegisterPage()` — name/email/password form, POST /api/auth/register, store token, redirect on success, show error on failure
    - Implement `generateDashboard(entities)` — summary cards with entity counts, fetch GET /api/{pluralEntityName} for each entity
    - Implement `generateListPage(entity)` — DataTable with fetch all, delete action calling DELETE /api/{pluralEntityName}/:id
    - Implement `generateFormPage(entity)` — FormField per field with create (POST) and edit (PUT) modes, field type to input type mapping
    - Implement `generateDetailPage(entity)` — single record display by ID
    - Implement `generateNavbar()` — app name + logout button
    - Implement `generateSidebar(entities)` — dashboard link + per-entity list page links
    - Implement `generateDataTable()` — generic table accepting columns and rows props
    - Implement `generateFormField()` — labeled input supporting text, number, select, date, checkbox based on field type
    - Implement `generateLayout()` — Navbar + Sidebar + main content wrapper
    - Implement CSS generator functions for Layout, Navbar, Sidebar, DataTable, FormField, Login, Register, Dashboard, and entity pages
    - The main `generateFrontendProject` function must assemble all files into a flat `Record<string, string>` map
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 12.1, 12.2_

  - [ ]* 1.2 Write property test: Generation Completeness — All Expected Files Exist
    - **Property 3: Generation Completeness — All Expected Files Exist**
    - **Validates: Requirements 2.1, 5.1, 5.3**

  - [ ]* 1.3 Write property test: package.json Includes Required Dependencies
    - **Property 4: package.json Includes Required Dependencies**
    - **Validates: Requirements 2.2**

  - [ ]* 1.4 Write property test: vite.config.js Contains Backend Proxy
    - **Property 5: vite.config.js Contains Backend Proxy**
    - **Validates: Requirements 2.3, 12.2**

  - [ ]* 1.5 Write property test: App.jsx Routes Cover All Entities
    - **Property 6: App.jsx Routes Cover All Entities**
    - **Validates: Requirements 2.6**

  - [ ]* 1.6 Write property test: api.js Configured with Backend URL and JWT Interceptor
    - **Property 7: api.js Configured with Backend URL and JWT Interceptor**
    - **Validates: Requirements 2.7**

  - [ ]* 1.7 Write property test: Dashboard References All Selected Entities
    - **Property 8: Dashboard References All Selected Entities**
    - **Validates: Requirements 4.1, 4.2**

  - [ ]* 1.8 Write property test: Form Pages Contain Inputs for All Entity Fields
    - **Property 9: Form Pages Contain Inputs for All Entity Fields**
    - **Validates: Requirements 5.2**

  - [ ]* 1.9 Write property test: CRUD Pages Use Correct API Endpoints
    - **Property 10: CRUD Pages Use Correct API Endpoints**
    - **Validates: Requirements 5.4, 5.5, 5.6**

  - [ ]* 1.10 Write property test: Generated Sidebar Contains Links for All Entities
    - **Property 11: Generated Sidebar Contains Links for All Entities**
    - **Validates: Requirements 6.2**

- [x] 2. Checkpoint — Verify generator module
  - Ensure all property tests pass for frontendCode.js, ask the user if questions arise.

- [x] 3. Create the frontendStore.js Zustand store
  - [x] 3.1 Create `admin-panel/src/stores/frontendStore.js`
    - State: `entities`, `selectedEntities`, `generatedFiles`, `generating`, `loading`, `error`
    - Implement `loadEntities()` — call `adminApi.get('/api/admin/entities')`, populate entities with name and field info
    - Implement `toggleEntity(entityName)` — add/remove from selectedEntities
    - Implement `selectAll()` / `deselectAll()`
    - Implement `generate()` — build entity schemas from selected entities, call `generateFrontendProject`, store result in `generatedFiles`
    - Implement `clearPreview()` — reset generatedFiles to null
    - Read `backendUrl` from localStorage with fallback to `http://localhost:3000`
    - Follow the same Zustand `create()` pattern as dockerStore.js and entityStore.js
    - _Requirements: 1.3, 1.5, 2.1, 8.1_

  - [ ]* 3.2 Write property test: Entity Toggle Selection Consistency
    - **Property 1: Entity Toggle Selection Consistency**
    - **Validates: Requirements 1.3**

  - [ ]* 3.3 Write unit tests for frontendStore
    - Test loadEntities populates entity list from API response
    - Test toggleEntity adds/removes from selectedEntities
    - Test selectAll/deselectAll work correctly
    - Test generate sets generatedFiles
    - Test error state set on failure
    - _Requirements: 1.3, 1.5_

- [x] 4. Create the EntitySelector component
  - [x] 4.1 Create `admin-panel/src/components/EntitySelector.jsx` and `admin-panel/src/components/EntitySelector.css`
    - Accept props: `entities`, `selectedEntities`, `onToggle`, `loading`, `error`
    - Render a grid of entity cards with checkbox, entity name, and field count
    - When no entities exist, display message: "No entities available. Create entities first using the Entity Generator."
    - When loading, show a loading indicator
    - When error, display the error message with a retry option
    - _Requirements: 1.1, 1.2, 1.4_

  - [ ]* 4.2 Write property test: Entity Display Shows Name and Field Count
    - **Property 2: Entity Display Shows Name and Field Count**
    - **Validates: Requirements 1.4**

  - [ ]* 4.3 Write unit tests for EntitySelector
    - Test renders checkboxes for each entity
    - Test shows "no entities" message when entities array is empty
    - Test displays field count per entity
    - Test calls onToggle when checkbox clicked
    - _Requirements: 1.1, 1.2, 1.4_

- [x] 5. Create the FrontendGenerator page
  - [x] 5.1 Create `admin-panel/src/pages/FrontendGenerator.jsx` and `admin-panel/src/pages/FrontendGenerator.css`
    - Load entities on mount via `useFrontendStore.loadEntities()`
    - Render EntitySelector for entity toggling
    - Show "Generate Frontend" button, disabled when no entities selected
    - On generate, call `useFrontendStore.generate()`
    - Render CodePreviewPanel (existing component) with generated files after generation
    - Provide "Download ZIP" button using `createZip` + `downloadBlob` from zipExport.js with filename `frontend-project.zip`
    - Show loading indicator on download button while ZIP is being generated
    - After download, show save-to-apps prompt (same pattern as DockerExporter)
    - On save, call `useAppsStore.saveApp` with app name, selected entity schemas, and frontendConfig metadata
    - Show confirmation message after save
    - Follow the same page structure and CSS patterns as DockerExporter.jsx and Pages.css
    - _Requirements: 1.1, 1.5, 2.1, 8.1, 8.2, 8.3, 9.1, 9.2, 9.3, 10.1, 10.2, 10.3_

  - [ ]* 5.2 Write unit tests for FrontendGenerator page
    - Test generate button disabled when no entities selected
    - Test shows CodePreviewPanel after generation
    - Test download triggers createZip with correct filename
    - Test save-to-apps prompt appears after download
    - _Requirements: 1.5, 8.1, 9.1, 10.1_

- [x] 6. Checkpoint — Verify store, component, and page
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Add to Sidebar and Router
  - [x] 7.1 Add Frontend nav item to `admin-panel/src/components/Sidebar.jsx`
    - Add `{ path: '/frontend', label: 'Frontend', icon: '🖥️' }` to the `menuItems` array
    - _Requirements: 11.1_

  - [x] 7.2 Add Frontend route to `admin-panel/src/App.jsx`
    - Import FrontendGenerator from `./pages/FrontendGenerator`
    - Add `<Route path="/frontend" element={<FrontendGenerator />} />` to the Routes block
    - _Requirements: 11.2_

  - [ ]* 7.3 Write unit tests for Sidebar and Router integration
    - Test Sidebar contains nav item for /frontend with "Frontend" label
    - Test App.jsx contains Route for /frontend mapping to FrontendGenerator
    - _Requirements: 11.1, 11.2_

- [x] 8. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- All new files are additive — only Sidebar.jsx and App.jsx receive minor additions
- Reuses existing CodePreviewPanel, zipExport, and appsStore patterns
