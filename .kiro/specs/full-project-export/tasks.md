# Implementation Plan: Full Project Export

## Overview

Implement a single "Export Full Project" action in the ProjectManager detail view that generates a complete runnable ZIP containing backend code, frontend code (optional), Docker config, and a README. The implementation extracts entity template generators into a shared module, creates an export service orchestrator, and adds UI controls for mode selection and export triggering.

## Tasks

- [x] 1. Extract entity template generators to shared module
  - [x] 1.1 Create `admin-panel/src/generators/entityTemplates.js` with extracted functions
    - Move `toCamelCase`, `toPlural`, `generateModelTemplate`, `generateRepositoryTemplate`, `generateServiceTemplate`, `generateControllerTemplate`, `generateRoutesTemplate`, `generateValidatorsTemplate` from `entityStore.js`
    - Export all functions as named exports
    - _Requirements: 3.1, 3.2_
  - [x] 1.2 Update `admin-panel/src/stores/entityStore.js` to import from `entityTemplates.js`
    - Remove the moved functions from entityStore.js
    - Import `toCamelCase`, `toPlural`, and all 6 `generate*Template` functions from `../generators/entityTemplates.js`
    - Keep `generateAppRegistrationTemplate` in the store (preview-only)
    - Verify the store's `generatePreview` method still works with the imported functions
    - _Requirements: 3.1_

- [x] 2. Create the export service
  - [x] 2.1 Create `admin-panel/src/services/exportService.js` with base file generators
    - Implement `generateBaseFiles(projectName)` returning hardcoded string templates for: `server.js`, `package.json`, `src/config/database.js`, `src/config/logger.js`, `src/middleware/auth.js`, `src/middleware/errorHandler.js`, `src/middleware/validator.js`, `src/utils/AppError.js`, `src/utils/responses.js`, `.env.example`
    - The `package.json` template must list all 10 runtime dependencies: express, mongoose, cors, helmet, dotenv, jsonwebtoken, bcryptjs, joi, express-rate-limit, winston
    - The `.env.example` must include all 8 env vars: PORT, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN, LOG_LEVEL, RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS
    - _Requirements: 5.1, 5.2, 5.3_
  - [x] 2.2 Implement entity file generation and app.js generation in `exportService.js`
    - Implement `generateEntityFiles(entities)` that calls entity template generators for each non-Auth entity, producing 6 files per entity at correct paths
    - Implement `generateAppJs(entities)` that produces a complete `src/app.js` with: helmet, cors, rate limiting, body parser, request logging, health route, auth routes, user routes, all entity route registrations, notFoundHandler, errorHandler
    - Implement `mergeEnvExamples(baseEnv, dockerEnv)` that deduplicates `.env.example` entries keeping Docker values as priority
    - _Requirements: 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 7.3, 11.1, 11.2_
  - [x] 2.3 Implement README generation and main `exportFullProject` orchestrator
    - Implement `generateReadme(project, mode)` that includes: project name as `# title`, entity list with field counts, Docker run instructions, non-Docker run instructions, and frontend instructions when mode is "full-stack"
    - Implement `exportFullProject(project, mode)` that: assembles base files, entity files, app.js, README, Docker config (mode-dependent), frontend files (if full-stack prefixed with `frontend/`), merges .env.example, creates ZIP via `createZip`, triggers download via `downloadBlob` with filename `{kebab-name}-full.zip`
    - _Requirements: 2.2, 2.4, 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 9.1, 9.2, 9.3, 11.3_

- [ ] 3. Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Add UI controls and translations
  - [x] 4.1 Add translation keys to `admin-panel/src/i18n/translations.js`
    - Add all 8 new keys under both `en` and `es` locales: `projectManager.exportMode`, `projectManager.backendOnly`, `projectManager.fullStack`, `projectManager.backendOnlyDesc`, `projectManager.fullStackDesc`, `projectManager.exportFullProject`, `projectManager.exportingFullProject`, `projectManager.exportFullProjectError`
    - _Requirements: 10.1, 10.2_
  - [x] 4.2 Add export mode selector and "Export Full Project" button to `admin-panel/src/pages/ProjectManager.jsx`
    - Add `exportMode` state defaulting to `'full-stack'`
    - Add `exportingFull` loading state
    - Add export mode selector (two-option radio/toggle) with descriptions, placed above the existing action buttons in the detail view
    - Add "Export Full Project" button (visually distinct, e.g. with 🚀 icon) that calls `exportFullProject(project, exportMode)` from exportService
    - Show loading indicator and disable button while exporting
    - Display error message on failure using the existing error state pattern
    - All new text must use `t()` from `useTranslation` — no hardcoded strings
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 2.5, 10.3_

- [ ] 5. Checkpoint
  - Ensure all tests pass, ask the user if questions arise.

- [ ]* 6. Property-based tests for export service
  - [ ]* 6.1 Write property test for entity file count and path invariant
    - **Property 1: Entity file count and path invariant**
    - Generate arbitrary lists of entity schemas (non-Auth), verify `generateEntityFiles` produces exactly 6×N files at the correct paths
    - **Validates: Requirements 3.1, 3.2, 3.3**
  - [ ]* 6.2 Write property test for app.js route registration completeness
    - **Property 2: App.js route registration completeness**
    - Generate arbitrary entity lists (excluding Auth), verify generated app.js contains import and `app.use` for every entity
    - **Validates: Requirements 4.1**
  - [ ]* 6.3 Write property test for mode-dependent frontend file inclusion
    - **Property 3: Mode-dependent frontend file inclusion**
    - For full-stack mode, verify all frontend generator files appear with `frontend/` prefix; for backend-only, verify no `frontend/` paths
    - **Validates: Requirements 6.1, 6.2, 6.3**
  - [ ]* 6.4 Write property test for .env.example merge deduplication
    - **Property 4: .env.example merge deduplication**
    - Generate arbitrary env key-value pairs, verify merged output has every unique key exactly once
    - **Validates: Requirements 7.3**
  - [ ]* 6.5 Write property test for README content completeness
    - **Property 5: README content completeness**
    - Generate arbitrary project names and entity lists, verify README contains `# {name}` and lists every non-Auth entity with field count
    - **Validates: Requirements 8.2, 8.3**
  - [ ]* 6.6 Write property test for Auth entity exclusion
    - **Property 6: Auth entity exclusion**
    - Generate entity lists that include Auth, verify no Auth-specific files in output and Auth not passed to frontend generator
    - **Validates: Requirements 11.2, 11.3**
  - [ ]* 6.7 Write property test for download filename correctness
    - **Property 7: Download filename correctness**
    - Generate arbitrary project names, verify filename equals `toKebabCase(name) + '-full.zip'`
    - **Validates: Requirements 2.4**

- [x] 7. Final checkpoint
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- The design uses JavaScript (React/Vite project) — all code is JS/JSX
- Base file templates are hardcoded as string literals in exportService.js since the browser cannot read server files
- The entity template generators are pure functions — extraction from entityStore.js is clean with no store dependencies
- `fast-check` is already a dev dependency in admin-panel/package.json
- Property tests validate the 7 correctness properties defined in the design document
