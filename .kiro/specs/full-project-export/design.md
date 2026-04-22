# Design Document: Full Project Export

## Overview

This feature adds a single "Export Full Project" action to the ProjectManager detail view that generates one ZIP file containing all backend code, frontend code (optional), Docker configuration, and a README — ready to run with `docker-compose up`.

The export is entirely client-side. A new `exportService.js` module orchestrates the generation by reusing existing generators (`entityStore` template functions, `frontendCode.js`, `dockerConfig.js`) and the existing `zipExport.js` utility. The user selects an export mode ("Backend Only" or "Full Stack") and clicks a button; the service assembles all files into a flat `Record<string, string>` map, creates a ZIP blob, and triggers a browser download.

No backend changes are required.

## Architecture

```mermaid
flowchart TD
    UI["ProjectManager.jsx\n(Export Mode Selector + Button)"]
    ES["exportService.js\n(Orchestrator)"]
    ET["entityTemplates.js\n(Extracted template generators)"]
    FG["frontendCode.js\n(generateFrontendProject)"]
    DG["dockerConfig.js\n(generateBackendOnly / generateFullStack)"]
    ZIP["zipExport.js\n(createZip + downloadBlob)"]

    UI -->|"exportFullProject(project, mode)"| ES
    ES -->|"per entity"| ET
    ES -->|"if Full Stack"| FG
    ES -->|"mode-dependent"| DG
    ES -->|"files map"| ZIP
    ZIP -->|"blob download"| UI
```

The key architectural decision is extracting the 6 entity template generators from `entityStore.js` into a new shared module `entityTemplates.js` under `admin-panel/src/generators/`. This keeps the store focused on state management while making the pure template functions importable by both the store and the export service.

### Design Decisions

1. **Extract entity templates to `generators/entityTemplates.js`**: The template generators (`generateModelTemplate`, `generateRepositoryTemplate`, etc.) are currently local functions inside `entityStore.js`. They are pure functions with no store dependency, so extracting them is clean. The entity store will import them from the new module.

2. **Hardcode base file templates as string literals in `exportService.js`**: The admin panel runs in the browser and cannot read server files. Hardcoding the templates (server.js, package.json, database.js, etc.) as template strings is the simplest, most self-contained approach. These templates mirror the actual backend files.

3. **Generate a complete `src/app.js`**: The existing `generateAppRegistrationTemplate` in entityStore produces only a snippet. The export service will generate a full `src/app.js` that imports and registers all entity routes, includes standard middleware setup, health check, auth routes, and error handling.

4. **Merge `.env.example` files**: Both the base files and Docker generator produce `.env.example`. The export service merges them by using the Docker-generated version (which is a superset) and ensuring no duplicates.

5. **Frontend files prefixed with `frontend/`**: When mode is "Full Stack", all files from `generateFrontendProject` are placed under the `frontend/` directory prefix in the ZIP.

## Components and Interfaces

### 1. `admin-panel/src/generators/entityTemplates.js` (New)

Extracted pure functions from `entityStore.js`:

```js
// Exported functions:
export function toCamelCase(name: string): string
export function toPlural(name: string): string
export function generateModelTemplate(schema: EntitySchema): string
export function generateRepositoryTemplate(schema: EntitySchema): string
export function generateServiceTemplate(schema: EntitySchema): string
export function generateControllerTemplate(schema: EntitySchema): string
export function generateRoutesTemplate(schema: EntitySchema): string
export function generateValidatorsTemplate(schema: EntitySchema): string
```

### 2. `admin-panel/src/services/exportService.js` (New)

Main orchestrator module:

```js
/**
 * @param {Object} project - Project object with { name, entities }
 * @param {'backend-only' | 'full-stack'} mode - Export mode
 * @returns {Promise<void>} - Triggers browser download
 */
export async function exportFullProject(project, mode)
```

Internal responsibilities:
- `generateBaseFiles(projectName)` → `Record<string, string>` — returns hardcoded base file templates (server.js, package.json, database.js, logger.js, auth.js, errorHandler.js, validator.js, AppError.js, responses.js, .env.example)
- `generateEntityFiles(entities)` → `Record<string, string>` — calls entity template generators for each non-Auth entity, placing files in correct paths
- `generateAppJs(entities)` → `string` — generates complete src/app.js with all entity route registrations
- `generateReadme(project, mode)` → `string` — generates README.md with project info and run instructions
- `mergeEnvExamples(baseEnv, dockerEnv)` → `string` — deduplicates .env.example entries
- Calls `generateFrontendProject` (if Full Stack) and prefixes paths with `frontend/`
- Calls `generateBackendOnly` or `generateFullStack` from dockerConfig.js
- Assembles all files into a single map, calls `createZip`, then `downloadBlob`

### 3. `admin-panel/src/stores/entityStore.js` (Modified)

- Remove the 6 template generator functions and the 2 helper functions (`toCamelCase`, `toPlural`)
- Import them from `generators/entityTemplates.js`
- `generateAppRegistrationTemplate` stays in the store (it's only used for preview snippets)

### 4. `admin-panel/src/pages/ProjectManager.jsx` (Modified)

- Add `exportMode` state (default: `'full-stack'`)
- Add export mode selector UI (two-option toggle/radio group)
- Add "Export Full Project" button with loading state
- Wire button to call `exportFullProject(project, exportMode)` from exportService
- Display error messages on failure
- All new text uses `useTranslation` hook

### 5. `admin-panel/src/i18n/translations.js` (Modified)

New keys added under both `en` and `es`:

| Key | EN | ES |
|-----|----|----|
| `projectManager.exportMode` | Export Mode | Modo de exportación |
| `projectManager.backendOnly` | Backend Only | Solo Backend |
| `projectManager.fullStack` | Full Stack | Full Stack |
| `projectManager.backendOnlyDesc` | Backend code + Docker | Código backend + Docker |
| `projectManager.fullStackDesc` | Backend + Frontend + Docker | Backend + Frontend + Docker |
| `projectManager.exportFullProject` | Export Full Project | Exportar Proyecto Completo |
| `projectManager.exportingFullProject` | Exporting... | Exportando... |
| `projectManager.exportFullProjectError` | Error exporting full project: {message} | Error al exportar proyecto completo: {message} |

## Data Models

### EntitySchema (existing)

```ts
interface EntitySchema {
  entityName: string;          // PascalCase, e.g. "Product"
  fields: Field[];
}

interface Field {
  name: string;
  type: 'String' | 'Number' | 'Boolean' | 'Date' | 'ObjectId' | 'Array';
  required: boolean;
  default?: any;
  ref?: string;
  validations?: {
    minlength?: number;
    maxlength?: number;
    min?: number;
    max?: number;
    enum?: string[];
    match?: string;
  };
}
```

### Project (existing)

```ts
interface Project {
  id: string;
  name: string;
  createdAt: string;
  entities: EntitySchema[];
  dockerConfig: { mode: string; frontendConfig: object } | null;
  connectionConfig: object | null;
}
```

### ExportMode (new, string literal)

```ts
type ExportMode = 'backend-only' | 'full-stack';
```

### ZIP File Map (internal)

The export service builds a `Record<string, string>` where keys are file paths relative to the ZIP root and values are file contents. This is the same format used by `createZip` in `zipExport.js`.


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Entity file count and path invariant

*For any* list of N entity schemas (none named "Auth"), calling `generateEntityFiles` SHALL produce exactly 6 × N files, and each entity SHALL have files at exactly these paths: `src/models/{Name}.js`, `src/repositories/{Name}Repository.js`, `src/services/{Name}Service.js`, `src/controllers/{Name}Controller.js`, `src/routes/{camelName}Routes.js`, `src/validators/{camelName}Schemas.js`.

**Validates: Requirements 3.1, 3.2, 3.3**

### Property 2: App.js route registration completeness

*For any* list of entity schemas (excluding "Auth"), the generated `src/app.js` SHALL contain an import statement and an `app.use('/api/{pluralCamelCase}', ...)` registration for every entity in the list.

**Validates: Requirements 4.1**

### Property 3: Mode-dependent frontend file inclusion

*For any* project with entities, when the export mode is "Full Stack", all files produced by the frontend generator SHALL appear in the output with paths prefixed by `frontend/`. When the export mode is "Backend Only", no file path in the output SHALL start with `frontend/`.

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 4: .env.example merge deduplication

*For any* two `.env.example` strings (one from base files, one from Docker generator), the merged output SHALL contain every unique environment variable key from both inputs exactly once, with no duplicate keys.

**Validates: Requirements 7.3**

### Property 5: README content completeness

*For any* project with a name and a list of entities, the generated README.md SHALL contain the project name as a markdown title (`# {name}`) and SHALL list every non-Auth entity with its correct field count.

**Validates: Requirements 8.2, 8.3**

### Property 6: Auth entity exclusion

*For any* project whose entities include an "Auth" entity, the export SHALL NOT produce any entity-specific backend files (model, repository, service, controller, routes, validators) for "Auth", and the frontend generator SHALL NOT receive "Auth" in its entity list.

**Validates: Requirements 11.2, 11.3**

### Property 7: Download filename correctness

*For any* project name, the download filename SHALL equal `toKebabCase(projectName) + '-full.zip'`.

**Validates: Requirements 2.4**

## Error Handling

| Scenario | Handling |
|----------|----------|
| Project has no non-Auth entities | Export proceeds with only base files, Docker config, and README. No entity-specific files are generated. |
| Entity schema has empty fields array | Template generators produce valid files with empty schema definitions. |
| `createZip` throws (e.g., memory) | The `exportFullProject` function rejects; the UI catches the error and displays it via the error state. |
| `generateFrontendProject` throws | Same as above — error propagates to UI. |
| Invalid entity name (empty string) | The entity template generators already throw on empty names. The error propagates to the UI. |
| Project name with special characters | `toKebabCase` normalizes the name for the filename. The README uses the original name. |

## Testing Strategy

### Unit Tests (Example-Based)

- **Export mode UI**: Verify the selector renders with two options, defaults to "Full Stack", and shows correct descriptions on selection.
- **Export button states**: Verify loading indicator, disabled state during export, and error display on failure.
- **Base files inclusion**: Verify all 9 base files are present with expected content patterns (e.g., package.json has all 10 dependencies, .env.example has all 8 env vars).
- **App.js static content**: Verify middleware setup (helmet, cors, rate limiting), health check route, auth route, and error handlers are present.
- **Docker file inclusion**: Verify correct Docker files per mode (backend-only: 3 files, full-stack: 5 files).
- **README static content**: Verify Docker run instructions and non-Docker run instructions are present.
- **Translation keys**: Verify all new keys exist in both `en` and `es` locales.
- **User entity handling**: Verify User entity gets full 6 backend files.

### Property-Based Tests

Property-based testing is appropriate here because the export service contains pure functions whose behavior varies meaningfully with input (entity names, field counts, entity list composition, project names). The `fast-check` library (already a dev dependency) will be used.

- Each property test runs a minimum of 100 iterations.
- Each test is tagged with: `Feature: full-project-export, Property {N}: {title}`
- Properties 1–7 from the Correctness Properties section above are each implemented as a single property-based test.

### Integration Tests

- End-to-end test: Create a project with 2–3 entities, call `exportFullProject` in both modes, verify the resulting file map has the expected structure and file count.
