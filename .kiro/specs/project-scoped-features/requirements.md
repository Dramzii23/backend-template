# Requirements Document

## Introduction

This feature set enhances the admin panel's project-scoped experience with three improvements: (1) the API Explorer filters endpoints to show only those relevant to the active project's entities, (2) the ProjectManager detail view gains full entity management capabilities (add, edit, remove entities and their fields), and (3) the Dashboard includes a comprehensive, always-accessible documentation section explaining every section of the admin panel.

## Glossary

- **Admin_Panel**: The React/Vite frontend application used to manage the backend, including entity generation, API exploration, Docker export, and project management.
- **API_Explorer**: The admin panel page (`/api`) that loads backend routes via `GET /api/admin/routes` and allows users to build and send HTTP requests against those endpoints.
- **Project_Manager**: The admin panel page (`/projects`) that allows users to create, view, export, import, and delete projects.
- **Project**: A user-created configuration stored in localStorage containing a name, creation date, a list of Entity_Schemas, Docker configuration, and connection configuration.
- **Entity_Schema**: An object with `entityName` (string) and `fields` (array of Field_Definitions) representing a backend entity within a project.
- **Field_Definition**: An object with `name`, `type`, `required`, and `validations` properties that describes a single field of an Entity_Schema.
- **Active_Project**: The currently selected Project, identified by `activeProjectId` in the projectStore, whose data is loaded into other stores.
- **Route**: An object returned by `GET /api/admin/routes` containing `method`, `path`, `resource`, and `middlewares` properties representing a backend API endpoint.
- **Base_Entities**: The default entities (User, Auth) automatically included when a new Project is created.
- **Dashboard**: The admin panel landing page (`/`) showing backend health status, statistics, active project info, and quick actions.
- **Documentation_Section**: A collapsible UI section on the Dashboard that provides descriptions and usage guidance for every section of the Admin_Panel.
- **Route_Filter**: The logic in the API_Explorer that determines which Routes to display based on the Active_Project's Entity_Schemas.

---

## Requirements

### Requirement 1: Project-Scoped API Explorer Filtering

**User Story:** As a developer, I want the API Explorer to show only the endpoints relevant to my active project's entities, so that I can focus on testing my project's API without noise from unrelated endpoints.

#### Acceptance Criteria

1. WHILE an Active_Project is set, THE API_Explorer SHALL display only Routes whose `resource` matches an entity name from the Active_Project's Entity_Schemas, plus Routes with resource values of "auth", "admin", or "health".
2. WHILE no Active_Project is set, THE API_Explorer SHALL display all Routes returned by the backend.
3. WHEN the Active_Project changes, THE API_Explorer SHALL re-filter the displayed Routes to reflect the new Active_Project's Entity_Schemas.
4. THE Route_Filter SHALL match a Route's `resource` to an Entity_Schema's `entityName` using case-insensitive comparison, accepting singular, plural with "s" suffix, and plural with "es" suffix forms.
5. WHEN the Active_Project is set, THE API_Explorer SHALL display a banner indicating the active project name and the number of filtered endpoints shown versus total available endpoints.
6. WHEN the user clicks "Refresh Routes" while an Active_Project is set, THE API_Explorer SHALL reload Routes from the backend and re-apply the Route_Filter.

### Requirement 2: Add New Entity to Project

**User Story:** As a developer, I want to add new entities to my project from the ProjectManager detail view, so that I can expand my project beyond the base User/Auth entities without leaving the project context.

#### Acceptance Criteria

1. WHEN the user is on the Project_Manager detail view, THE Project_Manager SHALL display an "Add Entity" button.
2. WHEN the user clicks "Add Entity", THE Project_Manager SHALL display an inline form with fields for entity name and an initial Field_Definition.
3. WHEN the user submits a valid Entity_Schema via the add-entity form, THE Project_Manager SHALL append the new Entity_Schema to the Active_Project's entities array and persist the change to localStorage.
4. IF the user submits an entity name that already exists in the Active_Project, THEN THE Project_Manager SHALL display an error message indicating the entity name is duplicated and reject the submission.
5. IF the user submits an empty entity name, THEN THE Project_Manager SHALL display a validation error and reject the submission.
6. THE Project_Manager add-entity form SHALL allow the user to add multiple Field_Definitions before submitting, each with name, type, required flag, and validations.

### Requirement 3: Edit Entity Within Project

**User Story:** As a developer, I want to edit entities within my project, so that I can modify field definitions, add new fields, or remove fields as my project evolves.

#### Acceptance Criteria

1. WHEN the user clicks on an entity in the Project_Manager detail view, THE Project_Manager SHALL expand the entity to show all its Field_Definitions in an editable form.
2. WHEN the user modifies a Field_Definition and confirms the change, THE Project_Manager SHALL update the corresponding Entity_Schema in the Active_Project and persist the change to localStorage.
3. WHEN the user adds a new Field_Definition to an existing entity, THE Project_Manager SHALL append the field to the Entity_Schema's fields array and persist the change to localStorage.
4. WHEN the user removes a Field_Definition from an entity, THE Project_Manager SHALL remove the field from the Entity_Schema's fields array and persist the change to localStorage.
5. IF the user attempts to save a Field_Definition with an empty name, THEN THE Project_Manager SHALL display a validation error and reject the change.
6. IF the user attempts to add a Field_Definition with a name that already exists in the same Entity_Schema, THEN THE Project_Manager SHALL display a duplicate field name error and reject the addition.

### Requirement 4: Remove Entity From Project

**User Story:** As a developer, I want to remove entities from my project, so that I can clean up entities I no longer need.

#### Acceptance Criteria

1. WHEN the user is on the Project_Manager detail view, THE Project_Manager SHALL display a remove button for each entity in the entity list.
2. WHEN the user clicks the remove button for an entity, THE Project_Manager SHALL display a confirmation dialog stating the entity name that will be removed.
3. WHEN the user confirms entity removal, THE Project_Manager SHALL remove the Entity_Schema from the Active_Project's entities array and persist the change to localStorage.
4. WHEN the user cancels entity removal, THE Project_Manager SHALL close the confirmation dialog and retain the entity unchanged.
5. THE Project_Manager SHALL allow removal of Base_Entities (User, Auth) with the same confirmation flow as custom entities.

### Requirement 5: Dashboard Documentation Section

**User Story:** As a developer, I want a comprehensive documentation section on the Dashboard, so that I can understand what each section of the admin panel does and how to use it at any time.

#### Acceptance Criteria

1. THE Dashboard SHALL display a "Documentation" section that is always visible and accessible to all users.
2. THE Documentation_Section SHALL be collapsible, allowing the user to expand or collapse it.
3. THE Documentation_Section SHALL contain a subsection for each of the following admin panel sections: Dashboard, Projects, Entity Generator, API Explorer, Connection Manager, Docker Exporter, Frontend Generator, and Apps Manager.
4. WHEN the user expands a subsection, THE Documentation_Section SHALL display a description of the section's purpose, its main features, and basic usage instructions.
5. THE Documentation_Section SHALL persist its collapsed or expanded state across page navigations within the same session using component state.
6. WHEN the user collapses the Documentation_Section, THE Dashboard SHALL hide all subsection content and display only the section header with an expand indicator.

### Requirement 6: Language Switching (Español / English)

**User Story:** As a developer, I want to switch the admin panel's language between Spanish and English, so that I can use the interface in my preferred language.

#### Acceptance Criteria

1. THE Admin_Panel SHALL support two languages: Spanish (es) and English (en).
2. THE Admin_Panel SHALL display a language toggle control accessible from the Navbar or Sidebar on all pages.
3. WHEN the user selects a language, THE Admin_Panel SHALL immediately update all UI labels, buttons, messages, placeholders, and descriptions to the selected language without requiring a page reload.
4. THE Admin_Panel SHALL persist the selected language preference in localStorage under the key `admin_language`.
5. WHEN the Admin_Panel loads, THE Admin_Panel SHALL restore the language preference from localStorage. IF no preference is stored, THE Admin_Panel SHALL default to English (en).
6. THE language toggle SHALL display the current language with a visual indicator (e.g., flag icon or language code) and allow switching with a single click.
7. ALL static text in the Admin_Panel SHALL be translatable, including: page titles, subtitles, button labels, form labels, placeholder text, error messages, success messages, documentation content, stat card labels, and navigation items.

---

## UML Diagrams

### Use Case Diagram

```mermaid
flowchart LR
    Dev((Developer))

    subgraph API_Explorer["API Explorer"]
        UC1[Filter endpoints\nby project entities]
        UC1a[Match singular/plural\nresource names]
        UC1b[Show filter banner\nwith counts]
        UC1c[Refresh & re-filter\nroutes]
    end

    subgraph Entity_Management["Entity Management"]
        UC2[Add new entity\nto project]
        UC2a[Validate duplicate\nentity names]
        UC2b[Add multiple\nfield definitions]
        UC3[Edit entity\nfields]
        UC3a[Add/remove\nfield definitions]
        UC3b[Validate duplicate\nfield names]
        UC4[Remove entity\nfrom project]
        UC4a[Confirm entity\ndeletion]
    end

    subgraph Documentation["Dashboard Documentation"]
        UC5[View documentation\nsection]
        UC5a[Expand/collapse\nsubsections]
        UC5b[Read section\npurpose & usage]
    end

    subgraph Localization["Language"]
        UC6[Switch language\nES / EN]
        UC6a[Persist preference\nin localStorage]
    end

    Dev --> UC1
    Dev --> UC2
    Dev --> UC3
    Dev --> UC4
    Dev --> UC5
    Dev --> UC6

    UC1 -.->|includes| UC1a
    UC1 -.->|includes| UC1b
    UC1 -.->|includes| UC1c
    UC2 -.->|includes| UC2a
    UC2 -.->|includes| UC2b
    UC3 -.->|includes| UC3a
    UC3 -.->|includes| UC3b
    UC4 -.->|includes| UC4a
    UC5 -.->|includes| UC5a
    UC5 -.->|includes| UC5b
    UC6 -.->|includes| UC6a
```

### Entity Management Activity Diagram

```mermaid
stateDiagram-v2
    [*] --> ProjectDetail: Open project

    state ProjectDetail {
        [*] --> ViewEntities
        ViewEntities --> AddEntity: Click "Add Entity"
        ViewEntities --> EditEntity: Click on entity
        ViewEntities --> RemoveEntity: Click remove button

        state AddEntity {
            [*] --> FillEntityName
            FillEntityName --> AddFields: Name valid
            FillEntityName --> ShowNameError: Name empty or duplicate
            ShowNameError --> FillEntityName
            AddFields --> AddMoreFields: Click "Add Field"
            AddFields --> SubmitEntity: Click "Save"
            AddMoreFields --> AddFields
            SubmitEntity --> [*]: Entity added & persisted
        }

        state EditEntity {
            [*] --> ShowFields: Expand entity
            ShowFields --> ModifyField: Edit field
            ShowFields --> AddNewField: Add field
            ShowFields --> RemoveField: Remove field
            ModifyField --> ShowFields: Change persisted
            AddNewField --> ShowFields: Field added
            RemoveField --> ShowFields: Field removed
        }

        state RemoveEntity {
            [*] --> ConfirmDialog
            ConfirmDialog --> [*]: Cancelled
            ConfirmDialog --> EntityRemoved: Confirmed
            EntityRemoved --> [*]: Entity removed & persisted
        }

        AddEntity --> ViewEntities
        EditEntity --> ViewEntities: Collapse entity
        RemoveEntity --> ViewEntities
    }
```

### API Explorer Filtering Sequence Diagram

```mermaid
sequenceDiagram
    actor Dev as Developer
    participant AE as API Explorer
    participant AS as apiStore
    participant PS as projectStore
    participant BE as Backend API

    Dev->>AE: Open API Explorer
    AE->>AS: loadRoutes()
    AS->>BE: GET /api/admin/routes
    BE-->>AS: All routes
    AE->>PS: getActiveProject()
    PS-->>AE: Active project (entities)

    alt Active Project exists
        AE->>AE: Filter routes by project entities
        AE->>AE: Show banner: "Project X - N/M endpoints"
        AE-->>Dev: Display filtered routes
    else No Active Project
        AE-->>Dev: Display all routes
    end

    Dev->>AE: Select POST endpoint
    AE->>AE: Match route.resource to entitySchema
    AE->>AE: generateBodyTemplate(fields)
    AE-->>Dev: Auto-fill request body with template

    Dev->>AE: Click "Refresh Routes"
    AE->>AS: loadRoutes()
    AS->>BE: GET /api/admin/routes
    BE-->>AS: All routes
    AE->>AE: Re-apply filter
    AE-->>Dev: Display filtered routes
```

### Documentation Section Class Diagram

```mermaid
classDiagram
    class DocumentationSection {
        -boolean isCollapsed
        -Map~string,boolean~ subsectionStates
        +toggle()
        +toggleSubsection(name)
        +render()
    }

    class DocSubsection {
        +string name
        +string icon
        +string purpose
        +string[] features
        +string usageInstructions
    }

    DocumentationSection "1" --> "8" DocSubsection : contains

    class DocSubsection_Dashboard {
        name = "Dashboard"
        icon = "📊"
        purpose = "Backend health & project overview"
    }
    class DocSubsection_Projects {
        name = "Projects"
        icon = "📁"
        purpose = "Create & manage backend projects"
    }
    class DocSubsection_EntityGen {
        name = "Entity Generator"
        icon = "⚙️"
        purpose = "Generate backend entity files"
    }
    class DocSubsection_APIExplorer {
        name = "API Explorer"
        icon = "📡"
        purpose = "Test API endpoints"
    }
    class DocSubsection_Connections {
        name = "Connection Manager"
        icon = "🔌"
        purpose = "Generate API client code"
    }
    class DocSubsection_Docker {
        name = "Docker Exporter"
        icon = "🐳"
        purpose = "Export Docker configuration"
    }
    class DocSubsection_Frontend {
        name = "Frontend Generator"
        icon = "🖥️"
        purpose = "Generate React frontend project"
    }
    class DocSubsection_Apps {
        name = "Apps Manager"
        icon = "📦"
        purpose = "Manage saved applications"
    }

    DocSubsection <|-- DocSubsection_Dashboard
    DocSubsection <|-- DocSubsection_Projects
    DocSubsection <|-- DocSubsection_EntityGen
    DocSubsection <|-- DocSubsection_APIExplorer
    DocSubsection <|-- DocSubsection_Connections
    DocSubsection <|-- DocSubsection_Docker
    DocSubsection <|-- DocSubsection_Frontend
    DocSubsection <|-- DocSubsection_Apps
```
