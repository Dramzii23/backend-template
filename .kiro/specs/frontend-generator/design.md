# Design Document: Frontend Generator

## Overview

The Frontend Generator is a new page in the admin panel that produces a complete, runnable React/Vite frontend project from entity schemas defined in the Entity Generator. It follows the same client-side generation pattern established by `clientCode.js` and `dockerConfig.js` — a pure function receives entity schemas and returns a `Record<string, string>` map of file paths to file contents.

The generated project includes authentication pages (Login/Register), a dashboard with entity counts, full CRUD pages (List, Form, Detail) per selected entity, reusable layout components (Navbar, Sidebar, DataTable, FormField, Layout), an Axios-based API service layer pre-connected to the backend, React Router navigation, and clean CSS styling. Output can be previewed in a tabbed code viewer, downloaded as a ZIP via the existing `zipExport.js` utility, or saved to the Apps Manager.

### Key Design Decisions

1. **Client-side generation only**: Like `dockerConfig.js` and `clientCode.js`, the generator runs entirely in the browser. No new backend endpoints are needed.
2. **Additive integration**: Only `Sidebar.jsx` (add nav item) and `App.jsx` (add route) are modified. All new functionality lives in new files.
3. **Reuse existing patterns**: The page follows the same structure as `DockerExporter` (store + generator + preview + ZIP export + save-to-apps flow).
4. **Entity schemas from API**: Entities are fetched via `GET /api/admin/entities`, then their full schemas are retrieved from the `entityStore` pattern or passed directly from the admin API.
5. **Pluralization consistency**: The generator reuses the same `toPlural()` helper used in `entityStore.js` to ensure API endpoint paths match the backend.

## Architecture

```mermaid
graph TB
    subgraph "Admin Panel (Existing)"
        APP[App.jsx + Router]
        SB[Sidebar.jsx]
        
        subgraph "New Files"
            FGP[FrontendGenerator.jsx Page]
            ES_C[EntitySelector.jsx Component]
            FCS[frontendStore.js Store]
            FCG[frontendCode.js Generator]
        end
        
        subgraph "Reused Existing"
            CP[CodePreviewPanel.jsx]
            ZIP[zipExport.js]
            APPS[appsStore.js]
            AAPI[adminApi.js]
        end
    end
    
    APP -->|"/frontend" route| FGP
    SB -->|nav item| FGP
    FGP --> ES_C
    FGP --> CP
    FGP --> FCS
    FCS --> FCG
    FGP --> ZIP
    FGP --> APPS
    ES_C --> AAPI
    AAPI -->|GET /api/admin/entities| BACKEND[Backend API]
```

### Data Flow

1. **Entity Loading**: `FrontendGenerator` mounts → calls `frontendStore.loadEntities()` → `adminApi.get('/api/admin/entities')` → populates entity list with names.
2. **Entity Selection**: User toggles checkboxes → `frontendStore.toggleEntity(name)` updates `selectedEntities` set.
3. **Generation**: User clicks "Generate" → `frontendStore.generate()` → calls `generateFrontendProject(selectedEntitySchemas, config)` → stores result in `frontendStore.generatedFiles`.
4. **Preview**: `CodePreviewPanel` renders the `generatedFiles` map with tabbed file navigation.
5. **Download**: User clicks "Download ZIP" → `createZip(generatedFiles)` → `downloadBlob(blob, 'frontend-project.zip')`.
6. **Save to Apps**: After download, prompt appears → user names the app → `appsStore.saveApp({ name, entities, frontendConfig })`.

## Components and Interfaces

### New Files to Create

| File | Type | Description |
|---|---|---|
| `admin-panel/src/pages/FrontendGenerator.jsx` | Page | Main page component with entity selection, generate button, preview, download, save-to-apps |
| `admin-panel/src/pages/FrontendGenerator.css` | Styles | Page-specific styles for entity selector grid and generation controls |
| `admin-panel/src/components/EntitySelector.jsx` | Component | Checkbox grid of available entities with field counts |
| `admin-panel/src/components/EntitySelector.css` | Styles | Entity card grid styling |
| `admin-panel/src/stores/frontendStore.js` | Store | Zustand store for entity selection, generation state, generated files |
| `admin-panel/src/generators/frontendCode.js` | Generator | Pure function that produces the complete React/Vite project |

### Files to Modify (Additive Only)

| File | Change |
|---|---|
| `admin-panel/src/components/Sidebar.jsx` | Add `{ path: '/frontend', label: 'Frontend', icon: '🖥️' }` to `menuItems` array |
| `admin-panel/src/App.jsx` | Add `import FrontendGenerator` and `<Route path="/frontend" element={<FrontendGenerator />} />` |

### Component Hierarchy

```mermaid
graph TD
    FrontendGenerator --> EntitySelector
    FrontendGenerator --> CodePreviewPanel["CodePreviewPanel (existing)"]
    EntitySelector --> adminApi["adminApi (existing)"]
```

### EntitySelector Component

```jsx
// Props
{
  entities: Array<{ name: string, fieldCount: number }>,
  selectedEntities: string[],
  onToggle: (entityName: string) => void,
  loading: boolean,
  error: string | null
}
```

Renders a grid of entity cards. Each card shows the entity name, field count, and a checkbox. When no entities exist, displays a message directing the user to the Entity Generator page.

### FrontendGenerator Page

Orchestrates the full workflow:
1. Loads entities on mount via `frontendStore.loadEntities()`
2. Renders `EntitySelector` for entity toggling
3. Shows a "Generate Frontend" button (disabled when no entities selected)
4. On generate, calls `frontendStore.generate()`
5. Renders `CodePreviewPanel` with generated files
6. Provides "Download ZIP" button that calls `createZip` + `downloadBlob`
7. After download, shows save-to-apps prompt (same pattern as `DockerExporter`)

## Store Design

### `frontendStore.js`

```javascript
import { create } from 'zustand';
import adminApi from '../services/adminApi';
import { generateFrontendProject } from '../generators/frontendCode';

const useFrontendStore = create((set, get) => ({
  // State
  entities: [],           // Array<{ name: string, fieldCount: number, fields: Array }>
  selectedEntities: [],   // Array<string> — entity names
  generatedFiles: null,   // Record<string, string> | null
  generating: false,
  loading: false,
  error: null,

  // Actions
  loadEntities: async () => {
    set({ loading: true, error: null });
    try {
      const res = await adminApi.get('/api/admin/entities');
      const entityNames = res.data.data?.entities || res.data.entities || [];
      // For each entity, we store the name; field details come from
      // the entity schemas already known to the admin panel
      set({ entities: entityNames.map(name => ({ name })), loading: false });
    } catch (err) {
      set({ error: 'Failed to load entities', loading: false });
    }
  },

  toggleEntity: (entityName) => {
    set((state) => {
      const selected = state.selectedEntities.includes(entityName)
        ? state.selectedEntities.filter(n => n !== entityName)
        : [...state.selectedEntities, entityName];
      return { selectedEntities: selected };
    });
  },

  selectAll: () => {
    set((state) => ({
      selectedEntities: state.entities.map(e => e.name),
    }));
  },

  deselectAll: () => {
    set({ selectedEntities: [] });
  },

  generate: () => {
    const { selectedEntities, entities } = get();
    if (selectedEntities.length === 0) return;

    set({ generating: true, error: null });
    try {
      const backendUrl = localStorage.getItem('backendUrl') || 'http://localhost:3000';
      // Build entity schemas for selected entities
      const entitySchemas = selectedEntities.map(name => {
        const entity = entities.find(e => e.name === name);
        return { entityName: name, fields: entity?.fields || [] };
      });
      const files = generateFrontendProject(entitySchemas, { backendUrl });
      set({ generatedFiles: files, generating: false });
    } catch (err) {
      set({ error: 'Generation failed: ' + err.message, generating: false });
    }
  },

  clearPreview: () => {
    set({ generatedFiles: null });
  },
}));

export default useFrontendStore;
```

## Generator Module Design

### `frontendCode.js` — `generateFrontendProject(entitySchemas, config)`

**Signature**:
```javascript
export function generateFrontendProject(
  entitySchemas: Array<{ entityName: string, fields: Array<Field> }>,
  config: { backendUrl: string }
): Record<string, string>
```

**Input**:
- `entitySchemas`: Array of entity objects, each with `entityName` (PascalCase) and `fields` array
- `config.backendUrl`: Backend URL string (default `http://localhost:3000`)

**Output**: A flat `Record<string, string>` where keys are file paths (e.g., `src/pages/Login.jsx`) and values are file contents.

### Generated Project Structure

```
package.json
vite.config.js
index.html
src/
  main.jsx
  App.jsx
  App.css
  services/
    api.js
  pages/
    Login.jsx
    Login.css
    Register.jsx
    Register.css
    Dashboard.jsx
    Dashboard.css
    {EntityName}List.jsx
    {EntityName}Form.jsx
    {EntityName}Detail.jsx
  components/
    Navbar.jsx
    Navbar.css
    Sidebar.jsx
    Sidebar.css
    DataTable.jsx
    DataTable.css
    FormField.jsx
    FormField.css
    Layout.jsx
    Layout.css
```

### Helper Functions

```javascript
// Reused from entityStore.js pattern
function toPlural(name)        // "Task" → "Tasks", "Category" → "Categories"
function toCamelCase(name)     // "Product" → "product"
function toKebabCase(name)     // "ProductCategory" → "product-category"
```

### File Generation Breakdown

| File | Generator Function | Key Content |
|---|---|---|
| `package.json` | `generatePackageJson()` | React 18, react-router-dom, axios, vite |
| `vite.config.js` | `generateViteConfig(backendUrl)` | Proxy `/api` to backendUrl, output to `dist/` |
| `index.html` | `generateIndexHtml()` | Vite entry point with `<div id="root">` |
| `src/main.jsx` | `generateMain()` | `ReactDOM.createRoot` with `BrowserRouter` |
| `src/App.jsx` | `generateApp(entities)` | Route definitions for all pages |
| `src/App.css` | `generateAppCss()` | Global reset and base styles |
| `src/services/api.js` | `generateApiService(backendUrl)` | Axios instance with JWT interceptor |
| `src/pages/Login.jsx` | `generateLoginPage()` | Email/password form, POST /api/auth/login |
| `src/pages/Register.jsx` | `generateRegisterPage()` | Name/email/password form, POST /api/auth/register |
| `src/pages/Dashboard.jsx` | `generateDashboard(entities)` | Summary cards with entity counts |
| `src/pages/{Entity}List.jsx` | `generateListPage(entity)` | DataTable with fetch, delete action |
| `src/pages/{Entity}Form.jsx` | `generateFormPage(entity)` | FormField per field, create/edit modes |
| `src/pages/{Entity}Detail.jsx` | `generateDetailPage(entity)` | Single record display by ID |
| `src/components/Navbar.jsx` | `generateNavbar()` | App name + logout button |
| `src/components/Sidebar.jsx` | `generateSidebar(entities)` | Dashboard + entity list nav links |
| `src/components/DataTable.jsx` | `generateDataTable()` | Generic table with columns + rows props |
| `src/components/FormField.jsx` | `generateFormField()` | Labeled input supporting text/number/select/date |
| `src/components/Layout.jsx` | `generateLayout()` | Navbar + Sidebar + main content wrapper |
| CSS files | `generate*Css()` | Sidebar-plus-content layout, form/table/card styles |

## Data Models

### Input: Entity Schema (from `GET /api/admin/entities` + entity definitions)

```json
{
  "entityName": "Product",
  "fields": [
    {
      "name": "name",
      "type": "String",
      "required": true,
      "validations": { "minlength": 2, "maxlength": 100 }
    },
    {
      "name": "price",
      "type": "Number",
      "required": true,
      "validations": { "min": 0 }
    },
    {
      "name": "category",
      "type": "String",
      "required": false,
      "validations": { "enum": ["electronics", "clothing", "food"] }
    }
  ]
}
```

### Output: Generated Files Map

```json
{
  "package.json": "{ \"name\": \"frontend-app\", ... }",
  "vite.config.js": "import { defineConfig } from 'vite'; ...",
  "index.html": "<!DOCTYPE html>...",
  "src/main.jsx": "import React from 'react'; ...",
  "src/App.jsx": "import { Routes, Route } from 'react-router-dom'; ...",
  "src/services/api.js": "import axios from 'axios'; ...",
  "src/pages/Login.jsx": "...",
  "src/pages/ProductList.jsx": "...",
  "src/components/Navbar.jsx": "...",
  "src/App.css": "...",
  "..."
}
```

### Field Type to Input Type Mapping

| Entity Field Type | HTML Input Type | FormField Behavior |
|---|---|---|
| `String` | `text` | Standard text input |
| `Number` | `number` | Number input with min/max from validations |
| `Boolean` | `checkbox` | Checkbox input |
| `Date` | `date` | Date picker input |
| `ObjectId` | `text` | Text input for ID reference |
| `String` with `enum` | `select` | Dropdown with enum values as options |

### Frontend Store State Shape

```json
{
  "entities": [
    { "name": "Product", "fieldCount": 3, "fields": [...] },
    { "name": "Task", "fieldCount": 2, "fields": [...] }
  ],
  "selectedEntities": ["Product", "Task"],
  "generatedFiles": { "package.json": "...", "src/App.jsx": "..." },
  "generating": false,
  "loading": false,
  "error": null
}
```

### Apps Manager Entry (for saved frontend configs)

```json
{
  "id": "app_1700000000000",
  "name": "My Frontend App",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "entities": [
    { "entityName": "Product", "fields": [...] }
  ],
  "frontendConfig": {
    "backendUrl": "http://localhost:3000",
    "generatedAt": "2024-01-15T10:30:00.000Z",
    "entityCount": 2,
    "fileCount": 25
  },
  "status": "active"
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Entity Toggle Selection Consistency

*For any* list of entity names and *any* sequence of toggle operations, the `selectedEntities` array in the frontend store SHALL contain exactly those entity names that have been toggled an odd number of times.

**Validates: Requirements 1.3**

### Property 2: Entity Display Shows Name and Field Count

*For any* entity with a name and a non-negative number of fields, the EntitySelector component SHALL render output containing the entity name and the correct field count number.

**Validates: Requirements 1.4**

### Property 3: Generation Completeness — All Expected Files Exist

*For any* non-empty array of valid entity schemas, `generateFrontendProject` SHALL return a `Record<string, string>` containing at minimum: `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/App.css`, `src/services/api.js`, `src/pages/Login.jsx`, `src/pages/Register.jsx`, `src/pages/Dashboard.jsx`, `src/components/Navbar.jsx`, `src/components/Sidebar.jsx`, `src/components/DataTable.jsx`, `src/components/FormField.jsx`, `src/components/Layout.jsx`, and for each entity: `src/pages/{EntityName}List.jsx`, `src/pages/{EntityName}Form.jsx`, and `src/pages/{EntityName}Detail.jsx`.

**Validates: Requirements 2.1, 5.1, 5.3**

### Property 4: package.json Includes Required Dependencies

*For any* invocation of `generateFrontendProject` with any valid entity schemas, the generated `package.json` SHALL include `react`, `react-dom`, `react-router-dom`, and `axios` in `dependencies`, and `vite` and `@vitejs/plugin-react` in `devDependencies`.

**Validates: Requirements 2.2**

### Property 5: vite.config.js Contains Backend Proxy

*For any* `backendUrl` string passed to `generateFrontendProject`, the generated `vite.config.js` SHALL contain a proxy configuration that includes that `backendUrl` value targeting the `/api` path.

**Validates: Requirements 2.3, 12.2**

### Property 6: App.jsx Routes Cover All Entities

*For any* non-empty array of entity schemas, the generated `src/App.jsx` SHALL contain route definitions for `/login`, `/register`, `/` (dashboard), and for each entity: a list route, a create route, a detail route, and an edit route.

**Validates: Requirements 2.6**

### Property 7: api.js Configured with Backend URL and JWT Interceptor

*For any* `backendUrl` string, the generated `src/services/api.js` SHALL contain an Axios instance with `baseURL` set to that `backendUrl` and a request interceptor that reads a token from `localStorage`.

**Validates: Requirements 2.7**

### Property 8: Dashboard References All Selected Entities

*For any* non-empty array of entity schemas, the generated `src/pages/Dashboard.jsx` SHALL contain a reference to each entity name and a fetch call to the corresponding `GET /api/{pluralEntityName}` endpoint.

**Validates: Requirements 4.1, 4.2**

### Property 9: Form Pages Contain Inputs for All Entity Fields

*For any* entity schema with one or more fields, the generated `src/pages/{EntityName}Form.jsx` SHALL contain a form input reference (field name string) for each field defined in the entity schema.

**Validates: Requirements 5.2**

### Property 10: CRUD Pages Use Correct API Endpoints

*For any* entity schema, the generated list page SHALL contain a `DELETE` call to `/api/{pluralEntityName}`, and the generated form page SHALL contain both a `POST` call to `/api/{pluralEntityName}` and a `PUT` call to `/api/{pluralEntityName}`.

**Validates: Requirements 5.4, 5.5, 5.6**

### Property 11: Generated Sidebar Contains Links for All Entities

*For any* non-empty array of entity schemas, the generated `src/components/Sidebar.jsx` SHALL contain a navigation link to the dashboard (`/`) and a navigation link for each entity's list page.

**Validates: Requirements 6.2**

## Error Handling

### Frontend Generator Page

| Scenario | Behavior |
|---|---|
| `GET /api/admin/entities` fails (network error or timeout) | Display error message in EntitySelector: "Failed to load entities. Check your backend connection." Provide a retry button. |
| `GET /api/admin/entities` returns empty array | Display informational message: "No entities available. Create entities first using the Entity Generator." Disable generate button. |
| Generator function throws an error | Catch in `frontendStore.generate()`, set `error` state, display error message on page. Clear generating state. |
| ZIP creation fails (e.g., memory issue with very large projects) | Catch in download handler, display error toast, reset exporting state. |
| `localStorage.getItem('backendUrl')` returns null | Fall back to default `http://localhost:3000`. No error displayed. |
| `appsStore.saveApp` throws `QuotaExceededError` | Catch and display message: "Storage full. Delete old apps to free space." |
| User navigates away during generation | Generation is synchronous (pure function), so no cleanup needed. State resets on next mount. |

### Input Validation

| Validation | Behavior |
|---|---|
| No entities selected | Generate button is disabled. No error message needed. |
| Entity schema has no fields | Generator produces CRUD pages with empty form/table. No error — this is valid (entity may have only timestamps). |
| Entity name contains special characters | Handled upstream by Entity Generator validation. Frontend Generator trusts entity names from the API. |

## Testing Strategy

### Dual Testing Approach

The frontend generator uses two complementary testing strategies:

1. **Unit tests (example-based)**: Verify specific UI behaviors, edge cases, and integration points with concrete examples.
2. **Property-based tests**: Verify universal properties of the `generateFrontendProject` function across randomly generated entity schemas.

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (already installed in admin-panel).

**Configuration**:
- Minimum 100 iterations per property test
- Each test references its design document property
- Tag format: `Feature: frontend-generator, Property {number}: {property_text}`

**Custom Generators**:
- `entitySchemaArb`: Generates random entity schemas with PascalCase names and 1-10 fields of varying types
- `fieldArb`: Generates random field definitions with valid types (String, Number, Boolean, Date, ObjectId) and optional validations
- `backendUrlArb`: Generates random valid HTTP URLs

**Properties to implement** (see Correctness Properties section):
- Property 1: Entity toggle selection consistency
- Property 2: Entity display shows name and field count
- Property 3: Generation completeness — all expected files exist
- Property 4: package.json includes required dependencies
- Property 5: vite.config.js contains backend proxy
- Property 6: App.jsx routes cover all entities
- Property 7: api.js configured with backendUrl and JWT interceptor
- Property 8: Dashboard references all selected entities
- Property 9: Form pages contain inputs for all entity fields
- Property 10: CRUD pages use correct API endpoints
- Property 11: Generated Sidebar contains links for all entities

### Unit Tests (Example-Based)

| Area | Tests |
|---|---|
| EntitySelector | Renders checkboxes for each entity; shows "no entities" message when empty; displays field count per entity |
| FrontendGenerator page | Generate button disabled when no entities selected; shows CodePreviewPanel after generation; download triggers createZip with correct filename; save-to-apps prompt appears after download |
| frontendStore | loadEntities populates entity list from API; toggleEntity adds/removes from selection; selectAll/deselectAll work correctly; generate sets generatedFiles; error state set on failure |
| Generated Login.jsx | Contains email and password inputs; calls POST /api/auth/login; stores token in localStorage on success; displays error on failure |
| Generated Register.jsx | Contains name, email, password inputs; calls POST /api/auth/register |
| Generated Layout.jsx | Imports and renders Navbar and Sidebar |
| Generated CSS | Layout.css contains sidebar positioning; App.css contains base reset styles |
| Sidebar integration | Contains nav item for /frontend with "Frontend" label |
| App.jsx integration | Contains Route for /frontend mapping to FrontendGenerator |

### Test File Structure

```
admin-panel/
  src/
    __tests__/
      generators/
        frontendCode.test.js      # Properties 3-11 (generator properties)
      stores/
        frontendStore.test.js     # Property 1 (toggle), unit tests
      components/
        EntitySelector.test.js    # Property 2, unit tests
      pages/
        FrontendGenerator.test.js # Unit tests (page integration)
```
