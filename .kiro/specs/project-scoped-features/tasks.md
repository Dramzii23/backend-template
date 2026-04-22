# Implementation Plan: Project-Scoped Features

## Overview

This plan implements six enhancements to the admin panel in a dependency-aware order: i18n foundation first (cross-cutting), then language toggle, entity management CRUD, API Explorer filter improvements, Dashboard documentation section, and finally progressive i18n application to all pages. Each task builds on previous work and references specific requirements.

## Tasks

- [x] 1. Create i18n foundation (translations, language store, hook)
  - [x] 1.1 Create `admin-panel/src/i18n/translations.js` with `en` and `es` translation objects
    - Define flat dot-notation keys for all static text across the app: navbar, sidebar, dashboard, projectManager, apiExplorer, documentation, and common labels
    - Both locales must have identical key sets
    - _Requirements: 6.1, 6.7_

  - [x] 1.2 Create `admin-panel/src/stores/languageStore.js` with Zustand store
    - State: `locale` (default `'en'`), `setLocale(locale)`, `t(key, params?)`
    - `setLocale` persists to `localStorage` under key `admin_language`
    - On init, read `admin_language` from localStorage, default to `'en'` if absent or invalid
    - `t(key, params?)` looks up `translations[locale][key]`, replaces `{param}` placeholders, returns key as fallback
    - _Requirements: 6.3, 6.4, 6.5_

  - [x] 1.3 Create `admin-panel/src/i18n/useTranslation.js` hook
    - Thin wrapper selecting `t`, `locale`, `setLocale` from `languageStore`
    - _Requirements: 6.3_

  - [ ]* 1.4 Write property tests for translation system
    - **Property 6: Translation lookup correctness** — For any valid key and locale, `t(key)` returns `translations[locale][key]`
    - **Property 7: Language preference round-trip** — `setLocale(locale)` persists to localStorage and store state matches
    - **Property 8: Translation key coverage parity** — `en` and `es` have identical key sets
    - Test file: `admin-panel/src/__tests__/i18n/translations.test.js`
    - **Validates: Requirements 6.3, 6.4, 6.7**

- [x] 2. Add LanguageToggle component to Navbar
  - [x] 2.1 Create `admin-panel/src/components/LanguageToggle.jsx`
    - Button displaying current language code (EN/ES), toggles between `'en'` and `'es'` on click
    - Uses `useTranslation()` hook
    - _Requirements: 6.2, 6.6_

  - [x] 2.2 Integrate LanguageToggle into `admin-panel/src/components/Navbar.jsx`
    - Add LanguageToggle in the `navbar-right` section
    - Replace hardcoded "Backend Template Admin" title and "Online" badge with `t()` calls
    - _Requirements: 6.2, 6.3_

  - [x] 2.3 Apply i18n to `admin-panel/src/components/Sidebar.jsx`
    - Replace hardcoded menu labels and ProjectContextMenu text with `t()` calls
    - _Requirements: 6.3, 6.7_

- [x] 3. Checkpoint — Verify i18n foundation
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement entity management in ProjectManager
  - [x] 4.1 Add `updateEntityInProject` action to `admin-panel/src/stores/projectStore.js`
    - `updateEntityInProject(entityName, updatedSchema)` — updates the matching entity in the active project and persists to localStorage
    - _Requirements: 3.2, 3.3, 3.4_

  - [x] 4.2 Implement Add Entity form in `admin-panel/src/pages/ProjectManager.jsx`
    - Add state: `showAddEntity`, `newEntity { entityName, fields }`
    - "Add Entity" button in detail view entity list header
    - Inline form with entity name input + FieldEditor instances for fields + Add Field / Save / Cancel buttons
    - Validate: empty name → error, duplicate name → error
    - On save, call `addEntityToProject(entitySchema)` from projectStore
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [x] 4.3 Implement expandable entity editing in `admin-panel/src/pages/ProjectManager.jsx`
    - Add state: `expandedEntity` (entityName or null)
    - Clicking an entity row expands it to show FieldEditor instances for each field
    - Add Field / Save / Cancel buttons within expanded view
    - On save, call `updateEntityInProject(entityName, updatedSchema)`
    - Validate: empty field name → error, duplicate field name → error
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x] 4.4 Implement entity removal with confirmation dialog in `admin-panel/src/pages/ProjectManager.jsx`
    - Add state: `entityToRemove` (entityName or null)
    - Remove button on each entity row in detail view
    - Confirmation overlay dialog (same pattern as existing delete project dialog)
    - On confirm, call `removeEntityFromProject(entityName)`
    - On cancel, close dialog and retain entity
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 4.5 Write property tests for entity store actions
    - **Property 3: Add entity with uniqueness constraint** — addEntityToProject appends if unique, rejects if duplicate
    - **Property 4: Entity update persistence** — updateEntityInProject persists field modifications correctly
    - **Property 5: Entity removal** — removeEntityFromProject removes exactly one entity, array length decreases by one
    - Test file: `admin-panel/src/__tests__/stores/projectStore.entity.test.js`
    - **Validates: Requirements 2.3, 2.4, 3.2, 3.3, 3.4, 4.3**

- [x] 5. Checkpoint — Verify entity management
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Improve API Explorer filter banner
  - [x] 6.1 Extract route filtering logic into a pure utility function
    - Create `filterRoutesByProject(routes, entityNames)` and `resourceMatchesEntity(resource, entityName)` as importable functions in `admin-panel/src/pages/APIExplorer.jsx` (or a utils file)
    - Refactor existing `filteredRoutes` useMemo to use the extracted functions
    - _Requirements: 1.1, 1.4_

  - [x] 6.2 Enhance the filter banner in `admin-panel/src/pages/APIExplorer.jsx`
    - Replace the current simple info banner with a translatable banner showing: project name + "Showing {filtered} of {total} endpoints"
    - Use `t('apiExplorer.filterBanner', { name, filtered, total })` for the text
    - Ensure banner is hidden when no active project
    - _Requirements: 1.2, 1.5, 6.3_

  - [x] 6.3 Apply i18n to remaining APIExplorer static text
    - Replace hardcoded title, button labels, token label, and placeholder text with `t()` calls
    - _Requirements: 1.6, 6.3, 6.7_

  - [ ]* 6.4 Write property tests for route filtering
    - **Property 1: Route filter correctness** — filtered routes contain exactly auth/admin/health + entity-matching routes
    - **Property 2: Resource-entity name matching** — matcher returns true for singular, plural-s, plural-es, startsWith forms
    - Test file: `admin-panel/src/__tests__/utils/routeFilter.test.js`
    - **Validates: Requirements 1.1, 1.4**

- [x] 7. Implement Dashboard Documentation Section
  - [x] 7.1 Create `admin-panel/src/components/DocumentationSection.jsx`
    - Self-contained component with `isCollapsed` and `expandedSections` state
    - 8 subsections: Dashboard, Projects, Entity Generator, API Explorer, Connection Manager, Docker Exporter, Frontend Generator, Apps Manager
    - Each subsection: icon + title (clickable), purpose description, feature list, usage instructions
    - Uses `useTranslation()` for all text content
    - State persists across navigations within same session (component state), resets on full page reload
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [x] 7.2 Integrate DocumentationSection into `admin-panel/src/pages/Dashboard.jsx`
    - Add DocumentationSection below the Quick Actions section
    - Apply i18n to existing Dashboard static text (titles, labels, descriptions, button text)
    - _Requirements: 5.1, 6.3, 6.7_

- [x] 8. Apply i18n to remaining pages
  - [x] 8.1 Apply i18n to `admin-panel/src/pages/ProjectManager.jsx`
    - Replace all hardcoded Spanish/English text with `t()` calls
    - Include entity management form labels, error messages, button text, and confirmation dialogs
    - _Requirements: 6.3, 6.7_

  - [x] 8.2 Apply i18n to remaining pages and components
    - Apply `t()` calls to: ConnectionManager, EntityGenerator, DockerExporter, FrontendGenerator, AppsManager
    - Add any missing translation keys to `translations.js` for both locales
    - _Requirements: 6.3, 6.7_

- [x] 9. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- The i18n foundation is built first since it's a cross-cutting concern used by all subsequent tasks
- Entity management reuses the existing FieldEditor component for consistent UX
- The project already has `fast-check` v4.6.0 and `vitest` v4.1.4 installed
