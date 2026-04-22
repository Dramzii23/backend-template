# Design Document: Project-Scoped Features

## Overview

This design covers six enhancements to the admin panel: improved API Explorer filtering with project-scoped counts, full entity CRUD in the ProjectManager detail view, a collapsible documentation section on the Dashboard, and a complete i18n system supporting Spanish/English with localStorage persistence.

The admin panel is a React 18 + Vite SPA using Zustand for state management, React Router for navigation, and localStorage for persistence. All new features integrate into the existing component and store architecture.

### Key Design Decisions

1. **i18n via Zustand + hook pattern** — A `languageStore` holds the current locale and a `useTranslation()` hook provides a `t(key)` function. This avoids React Context re-render overhead and aligns with the existing Zustand-based architecture.
2. **Flat translation keys** — Keys use dot-notation namespacing (e.g., `projectManager.addEntity`) in a single translations object per locale. This keeps lookups O(1) and avoids nested object traversal.
3. **Entity management reuses FieldEditor** — The existing `FieldEditor` component is reused for both add and edit entity flows in ProjectManager, ensuring consistent field editing UX.
4. **New `updateEntityInProject` store action** — The projectStore currently has `addEntityToProject` and `removeEntityFromProject` but lacks an update action. A new `updateEntityInProject(entityName, updatedSchema)` action is needed.

## Architecture

### Component Architecture

```mermaid
graph TD
    App --> Navbar
    App --> Sidebar
    App --> Router

    Router --> Dashboard
    Router --> ProjectManager
    Router --> APIExplorer
    Router --> OtherPages[Other Pages...]

    Navbar --> LanguageToggle

    Dashboard --> DocumentationSection
    DocumentationSection --> DocSubsection[DocSubsection x8]

    ProjectManager --> EntityList
    ProjectManager --> AddEntityForm
    ProjectManager --> EditEntityPanel
    ProjectManager --> RemoveEntityDialog

    AddEntityForm --> FieldEditor
    EditEntityPanel --> FieldEditor

    APIExplorer --> FilterBanner
    APIExplorer --> RouteList
    APIExplorer --> RequestBuilder
```

### Store Architecture

```mermaid
graph LR
    languageStore -->|locale, t| AllComponents[All Components]
    projectStore -->|entities, CRUD actions| ProjectManager
    projectStore -->|activeProject| APIExplorer
    apiStore -->|routes| APIExplorer
    healthStore -->|stats| Dashboard
```

### i18n Data Flow

```mermaid
sequenceDiagram
    participant LS as localStorage
    participant Store as languageStore
    participant Hook as useTranslation()
    participant UI as Component

    Note over Store: On init
    Store->>LS: Read 'admin_language'
    LS-->>Store: 'es' | 'en' | null
    Store->>Store: Set locale (default 'en')

    Note over UI: On render
    UI->>Hook: useTranslation()
    Hook->>Store: subscribe to locale
    Store-->>Hook: current locale
    Hook-->>UI: { t, locale, setLocale }

    Note over UI: On language switch
    UI->>Hook: setLocale('es')
    Hook->>Store: setLocale('es')
    Store->>LS: Write 'admin_language' = 'es'
    Store-->>Hook: notify subscribers
    Hook-->>UI: re-render with new t()
```

## Components and Interfaces

### 1. Language System (`admin-panel/src/i18n/`)

#### `translations.js`
Exports a translations object keyed by locale code:

```js
export const translations = {
  en: {
    // Navbar
    'navbar.title': 'Backend Template Admin',
    'navbar.online': 'Online',
    // Sidebar
    'sidebar.dashboard': 'Dashboard',
    'sidebar.projects': 'Projects',
    'sidebar.connections': 'Connections',
    'sidebar.generator': 'Generator',
    'sidebar.apiExplorer': 'API Explorer',
    'sidebar.docker': 'Docker Export',
    'sidebar.frontend': 'Frontend',
    'sidebar.apps': 'Apps',
    'sidebar.noProject': 'No project',
    'sidebar.changeProject': 'Change project',
    'sidebar.openProject': 'Open project',
    'sidebar.createNew': 'Create new',
    'sidebar.noProjects': 'No projects',
    // ProjectManager
    'projectManager.title': 'Projects',
    'projectManager.addEntity': 'Add Entity',
    'projectManager.entityName': 'Entity Name',
    'projectManager.saveEntity': 'Save Entity',
    'projectManager.cancel': 'Cancel',
    'projectManager.removeEntity': 'Remove',
    'projectManager.confirmRemove': 'Are you sure you want to remove the entity "{name}"?',
    'projectManager.duplicateEntity': 'An entity with this name already exists',
    'projectManager.emptyEntityName': 'Entity name cannot be empty',
    'projectManager.duplicateField': 'A field with this name already exists',
    // APIExplorer
    'apiExplorer.title': 'API Explorer',
    'apiExplorer.filterBanner': 'Project: {name} — Showing {filtered} of {total} endpoints',
    'apiExplorer.refreshRoutes': 'Refresh Routes',
    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.documentation': 'Documentation',
    // ... (all static text)
  },
  es: {
    'navbar.title': 'Backend Template Admin',
    'navbar.online': 'En línea',
    'sidebar.dashboard': 'Dashboard',
    'sidebar.projects': 'Proyectos',
    // ... (Spanish translations for all keys)
  },
};
```

#### `languageStore.js` (`admin-panel/src/stores/languageStore.js`)

```js
// Interface
{
  locale: 'en' | 'es',
  setLocale: (locale: string) => void,
  t: (key: string, params?: Record<string, string>) => string,
}
```

- `setLocale(locale)` — Updates locale in store and persists to `localStorage` under key `admin_language`.
- `t(key, params?)` — Looks up `translations[locale][key]`, replaces `{param}` placeholders, returns key itself as fallback if not found.

#### `useTranslation()` hook (`admin-panel/src/i18n/useTranslation.js`)

Thin wrapper that selects `t`, `locale`, and `setLocale` from `languageStore`:

```js
export function useTranslation() {
  const locale = useLanguageStore((s) => s.locale);
  const setLocale = useLanguageStore((s) => s.setLocale);
  const t = useLanguageStore((s) => s.t);
  return { t, locale, setLocale };
}
```

#### `LanguageToggle` component (`admin-panel/src/components/LanguageToggle.jsx`)

A button in the Navbar that displays the current language code (EN/ES) and toggles on click. Shows a small flag or language code indicator.

### 2. API Explorer Enhancements (`APIExplorer.jsx`)

#### `FilterBanner` (inline in APIExplorer)

When an active project is set, displays:
- Project name
- Count of filtered routes vs total routes (e.g., "Showing 12 of 25 endpoints")

Replaces the current simple info banner. Uses `filteredRoutes.length` and `routes.length` for counts.

### 3. ProjectManager Entity Management

#### Updated `renderDetailView()` in `ProjectManager.jsx`

New state variables:
- `showAddEntity: boolean` — toggles the add-entity form
- `expandedEntity: string | null` — entityName of the currently expanded entity for editing
- `newEntity: { entityName: string, fields: Field[] }` — form state for new entity
- `entityToRemove: string | null` — entityName pending removal confirmation

New sub-renders:
- **Add Entity Form**: Inline form below entity list with entity name input + FieldEditor instances + Save/Cancel buttons.
- **Expandable Entity Row**: Clicking an entity row expands it to show FieldEditor instances for each field, plus Add Field / Save / Cancel buttons.
- **Remove Entity Dialog**: Confirmation overlay (same pattern as existing delete project dialog).

#### New `updateEntityInProject` action in `projectStore.js`

```js
updateEntityInProject: (entityName, updatedSchema) => {
  const { activeProjectId } = get();
  if (!activeProjectId) return;
  set((state) => {
    const projects = state.projects.map((p) => {
      if (p.id !== activeProjectId) return p;
      return {
        ...p,
        entities: p.entities.map((e) =>
          e.entityName === entityName ? { ...e, ...updatedSchema } : e
        ),
      };
    });
    saveToStorage(projects);
    return { projects };
  });
},
```

### 4. Dashboard Documentation Section

#### `DocumentationSection` component (`admin-panel/src/components/DocumentationSection.jsx`)

Props: none (self-contained, uses `useTranslation()` for text).

State:
- `isCollapsed: boolean` — overall section collapsed state
- `expandedSections: Set<string>` — which subsections are expanded

Contains 8 subsections, one per admin panel module. Each subsection has:
- Icon + title (clickable to expand/collapse)
- Purpose description
- Feature list
- Usage instructions

The collapsed/expanded state is held in component state (persists across navigations within the same session via React component lifecycle, resets on full page reload per Requirement 5.5).

## Data Models

### Translation Entry

```
translations: Record<'en' | 'es', Record<string, string>>
```

Flat key-value map. Keys use dot-notation namespacing. Values are plain strings with optional `{param}` placeholders.

### Entity Schema (existing, unchanged)

```
EntitySchema {
  entityName: string
  fields: FieldDefinition[]
}
```

### Field Definition (existing, unchanged)

```
FieldDefinition {
  name: string
  type: 'String' | 'Number' | 'Boolean' | 'Date' | 'ObjectId' | 'Array'
  required: boolean
  default: any | null
  ref: string | null
  validations: {
    minlength?: number | null
    maxlength?: number | null
    min?: number | null
    max?: number | null
    enum?: string[] | null
    match?: string | null
  }
}
```

### Language Store State

```
LanguageState {
  locale: 'en' | 'es'
  setLocale: (locale: string) => void
  t: (key: string, params?: Record<string, string>) => string
}
```

### Project (existing, unchanged)

```
Project {
  id: string
  name: string
  createdAt: string (ISO)
  entities: EntitySchema[]
  dockerConfig: object | null
  connectionConfig: object | null
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Route filter correctness

*For any* set of routes and *for any* active project with a set of entity schemas, the filtered routes SHALL contain exactly those routes whose `resource` is in `{auth, admin, health}` OR whose `resource` matches an entity name from the project (case-insensitive, accepting singular, plural-s, and plural-es forms), and no other routes.

**Validates: Requirements 1.1**

### Property 2: Resource-entity name matching

*For any* entity name string, the route resource matcher SHALL return true for the lowercase entity name, the entity name with an "s" suffix, the entity name with an "es" suffix, and strings that start with the entity name — all compared case-insensitively — and SHALL return false for unrelated resource strings.

**Validates: Requirements 1.4**

### Property 3: Add entity with uniqueness constraint

*For any* project and *for any* valid entity schema, calling `addEntityToProject` SHALL append the entity to the project's entities array if no entity with the same `entityName` already exists, and SHALL reject the addition (leaving entities unchanged) if a duplicate `entityName` is present.

**Validates: Requirements 2.3, 2.4**

### Property 4: Entity update persistence

*For any* project with at least one entity and *for any* valid field modification (add field, modify field, or remove field), calling `updateEntityInProject` SHALL persist the updated entity schema to the project in localStorage, and the resulting entity SHALL reflect exactly the changes made.

**Validates: Requirements 3.2, 3.3, 3.4**

### Property 5: Entity removal

*For any* project with at least one entity and *for any* entity in that project, calling `removeEntityFromProject` with that entity's name SHALL result in the project's entities array no longer containing that entity, and the array length SHALL decrease by exactly one.

**Validates: Requirements 4.3**

### Property 6: Translation lookup correctness

*For any* valid translation key that exists in the translations object and *for any* supported locale (`en` or `es`), calling `t(key)` while the store's locale is set to that locale SHALL return exactly `translations[locale][key]`.

**Validates: Requirements 6.3**

### Property 7: Language preference round-trip

*For any* supported locale value, calling `setLocale(locale)` and then reading `localStorage.getItem('admin_language')` SHALL return that same locale value, and the store's `locale` state SHALL equal that value.

**Validates: Requirements 6.4**

### Property 8: Translation key coverage parity

*For any* translation key present in `translations['en']`, that same key SHALL also be present in `translations['es']`, and vice versa — ensuring both locales have identical key sets with no missing translations.

**Validates: Requirements 6.7**

## Error Handling

### Entity Management Errors

| Error Condition | Handling | User Feedback |
|---|---|---|
| Empty entity name on add | Reject submission, keep form open | Inline validation error below name input |
| Duplicate entity name on add | Reject submission, keep form open | Inline error: "An entity with this name already exists" |
| Empty field name on save | Reject field save | Inline validation error via FieldEditor's existing `validateCamelCase` |
| Duplicate field name in entity | Reject field addition | Inline error: "A field with this name already exists" |
| localStorage quota exceeded on persist | Catch `QuotaExceededError`, show error banner | Error banner at top of ProjectManager: "Storage full — unable to save changes" |

### i18n Errors

| Error Condition | Handling | User Feedback |
|---|---|---|
| Missing translation key | `t(key)` returns the key itself as fallback | Developer sees raw key in UI (graceful degradation) |
| Invalid locale in localStorage | `setLocale` ignores invalid values, defaults to 'en' | No visible error — defaults silently |
| localStorage unavailable | Catch error in setLocale, locale still works in-memory | Language preference won't persist across reloads |

### API Explorer Errors

| Error Condition | Handling | User Feedback |
|---|---|---|
| Route loading fails | Existing error handling in apiStore | Existing UI feedback |
| Active project has no entities | Filter returns only auth/admin/health routes | Banner shows "Showing N of M endpoints" with reduced count |

## Testing Strategy

### Property-Based Tests (fast-check)

The project already uses `fast-check` (v4.6.0) and `vitest` (v4.1.4). All property tests will use these libraries.

Each property test MUST:
- Run a minimum of 100 iterations
- Reference its design document property in a tag comment
- Use `fc.assert(fc.property(...))` pattern

**Tests to implement:**

1. **Route filter correctness** — Generate random route arrays and entity schema arrays. Extract the filtering logic into a pure function `filterRoutesByProject(routes, entityNames)` and test it directly.
   - Tag: `Feature: project-scoped-features, Property 1: Route filter correctness`

2. **Resource-entity name matching** — Generate random entity name strings. Test the matcher function `resourceMatchesEntity(resource, entityName)` with singular, plural-s, plural-es, and startsWith forms.
   - Tag: `Feature: project-scoped-features, Property 2: Resource-entity name matching`

3. **Add entity with uniqueness** — Generate random project states and entity schemas. Test `addEntityToProject` store action behavior for both unique and duplicate names.
   - Tag: `Feature: project-scoped-features, Property 3: Add entity with uniqueness constraint`

4. **Entity update persistence** — Generate random entity schemas with fields. Apply random modifications (add/modify/remove field) via `updateEntityInProject`. Verify persistence.
   - Tag: `Feature: project-scoped-features, Property 4: Entity update persistence`

5. **Entity removal** — Generate random projects with multiple entities. Remove a random entity. Verify removal.
   - Tag: `Feature: project-scoped-features, Property 5: Entity removal`

6. **Translation lookup** — Generate random keys from the actual translations object. Verify `t(key)` returns the correct value for each locale.
   - Tag: `Feature: project-scoped-features, Property 6: Translation lookup correctness`

7. **Language preference round-trip** — Generate random locale values from `['en', 'es']`. Call `setLocale`, verify localStorage and store state match.
   - Tag: `Feature: project-scoped-features, Property 7: Language preference round-trip`

8. **Translation key parity** — Iterate all keys in both locale objects. Verify symmetric key coverage.
   - Tag: `Feature: project-scoped-features, Property 8: Translation key coverage parity`

### Unit Tests (vitest)

- **APIExplorer**: Banner renders with correct counts when project is active; banner hidden when no project; refresh re-applies filter.
- **ProjectManager**: Add Entity button visible in detail view; add entity form appears on click; expandable entity rows; remove confirmation dialog flow; cancel retains entity.
- **DocumentationSection**: All 8 subsections render; collapse/expand toggles work; subsection content includes purpose, features, usage.
- **LanguageToggle**: Renders current language; toggles on click; persists preference.
- **Dashboard**: Documentation section visible; integration with existing stats and quick actions.

### Test File Structure

```
admin-panel/src/__tests__/
  stores/
    projectStore.entity.test.js      (Properties 3, 4, 5)
  i18n/
    translations.test.js              (Properties 6, 7, 8)
  utils/
    routeFilter.test.js               (Properties 1, 2)
```
