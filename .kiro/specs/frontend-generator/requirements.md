# Requirements Document

## Introduction

The Frontend Generator is a new page in the existing admin panel that automatically generates a complete React/Vite frontend project based on entities created in the Entity Generator. The generated project includes authentication pages, a dashboard, CRUD pages for each selected entity, reusable components, an API service layer pre-connected to the backend, React Router navigation, and basic CSS styling. The generation runs entirely client-side (like the existing `clientCode.js` and `dockerConfig.js` generators), and the output can be previewed, downloaded as a ZIP, or saved to the Apps Manager.

## Glossary

- **Frontend_Generator_Page**: The new admin panel page (`/frontend`) that hosts the entity selection, generation controls, file preview, and export actions.
- **Entity_Selector**: A UI component that fetches available entities from `GET /api/admin/entities` and lets the user toggle which entities to include in the generated frontend.
- **Frontend_Code_Generator**: The client-side module (`generators/frontendCode.js`) that receives selected entity schemas and produces a `Record<string, string>` map of file paths to file contents representing a complete React/Vite project.
- **Generated_Project**: The complete React/Vite project output, including `package.json`, `vite.config.js`, `index.html`, source files, pages, components, and styles.
- **File_Preview_Panel**: A tabbed code preview (reusing the existing `CodePreview` component pattern) that displays all generated files.
- **ZIP_Exporter**: The mechanism (reusing `zipExport.js`) that packages all generated files into a downloadable `.zip` archive.
- **Apps_Manager**: The existing admin panel feature that persists app configurations to localStorage.
- **Frontend_Store**: The Zustand store (`stores/frontendStore.js`) that manages entity selection state, generation options, and the generated file preview.
- **Backend_URL**: The backend server URL stored in `localStorage` under the key `backendUrl`, defaulting to `http://localhost:3000`.
- **Entity_Schema**: An object with `entityName` (string) and `fields` (array of field definitions including name, type, required, validations) as returned by `GET /api/admin/entities`.

## Requirements

### Requirement 1: Entity Loading and Selection

**User Story:** As a developer, I want to select which entities to include in the generated frontend, so that I only get CRUD pages for the entities I need.

#### Acceptance Criteria

1. WHEN the Frontend_Generator_Page loads, THE Entity_Selector SHALL fetch the list of available entities from `GET /api/admin/entities` and display each entity with a checkbox.
2. WHEN no entities are returned from the API, THE Entity_Selector SHALL display a message indicating that no entities are available and that the user should create entities first using the Entity Generator.
3. WHEN the user toggles an entity checkbox, THE Frontend_Store SHALL update the selected entities list to reflect the current selection.
4. THE Entity_Selector SHALL display the entity name and the count of fields for each available entity.
5. WHEN the user has not selected any entity, THE Frontend_Generator_Page SHALL disable the generate button.

### Requirement 2: Frontend Project Generation

**User Story:** As a developer, I want to generate a complete React/Vite frontend project from my selected entities, so that I get a ready-to-run frontend connected to my backend.

#### Acceptance Criteria

1. WHEN the user clicks the generate button with one or more entities selected, THE Frontend_Code_Generator SHALL produce a complete React/Vite project structure as a `Record<string, string>` map of file paths to file contents.
2. THE Frontend_Code_Generator SHALL generate a `package.json` file that includes React 18, React Router DOM, Axios, and Vite as dependencies.
3. THE Frontend_Code_Generator SHALL generate a `vite.config.js` file with a proxy configuration pointing to the Backend_URL.
4. THE Frontend_Code_Generator SHALL generate an `index.html` file with the Vite entry point.
5. THE Frontend_Code_Generator SHALL generate a `src/main.jsx` entry file that mounts the React application with React Router.
6. THE Frontend_Code_Generator SHALL generate a `src/App.jsx` file that defines routes for the login page, register page, dashboard page, and CRUD pages for each selected entity.
7. THE Frontend_Code_Generator SHALL generate a `src/services/api.js` file with an Axios instance pre-configured with the Backend_URL and a request interceptor that attaches the JWT token from localStorage.

### Requirement 3: Authentication Pages Generation

**User Story:** As a developer, I want the generated frontend to include login and register pages, so that users can authenticate against the backend.

#### Acceptance Criteria

1. THE Frontend_Code_Generator SHALL generate a `src/pages/Login.jsx` page with email and password input fields and a submit button that calls `POST /api/auth/login`.
2. THE Frontend_Code_Generator SHALL generate a `src/pages/Register.jsx` page with name, email, and password input fields and a submit button that calls `POST /api/auth/register`.
3. WHEN authentication succeeds, THE generated login and register pages SHALL store the JWT token in localStorage and redirect the user to the dashboard page.
4. WHEN authentication fails, THE generated login and register pages SHALL display the error message returned by the API.

### Requirement 4: Dashboard Page Generation

**User Story:** As a developer, I want the generated frontend to include a dashboard page with summary statistics, so that users get an overview of the data.

#### Acceptance Criteria

1. THE Frontend_Code_Generator SHALL generate a `src/pages/Dashboard.jsx` page that displays a summary card for each selected entity showing the entity name and total record count.
2. WHEN the dashboard page loads, THE generated dashboard SHALL fetch the record count for each entity by calling the corresponding `GET /api/{pluralEntityName}` endpoint.

### Requirement 5: CRUD Pages Generation per Entity

**User Story:** As a developer, I want the generated frontend to include list, create, edit, and detail pages for each selected entity, so that users can manage entity records.

#### Acceptance Criteria

1. FOR EACH selected entity, THE Frontend_Code_Generator SHALL generate a list page (`src/pages/{EntityName}List.jsx`) that fetches and displays all records in a table using the `DataTable` component.
2. FOR EACH selected entity, THE Frontend_Code_Generator SHALL generate a form page (`src/pages/{EntityName}Form.jsx`) that renders input fields for each entity field using the `FormField` component and supports both create and edit modes.
3. FOR EACH selected entity, THE Frontend_Code_Generator SHALL generate a detail page (`src/pages/{EntityName}Detail.jsx`) that fetches and displays a single record by ID.
4. WHEN the user submits the create form, THE generated form page SHALL call `POST /api/{pluralEntityName}` with the form data.
5. WHEN the user submits the edit form, THE generated form page SHALL call `PUT /api/{pluralEntityName}/:id` with the updated form data.
6. WHEN the user clicks the delete button on the list page, THE generated list page SHALL call `DELETE /api/{pluralEntityName}/:id` and remove the record from the displayed list.

### Requirement 6: Reusable Components Generation

**User Story:** As a developer, I want the generated frontend to include reusable layout and UI components, so that the project has a consistent structure.

#### Acceptance Criteria

1. THE Frontend_Code_Generator SHALL generate a `src/components/Navbar.jsx` component that displays the application name and a logout button.
2. THE Frontend_Code_Generator SHALL generate a `src/components/Sidebar.jsx` component that displays navigation links to the dashboard and to each entity list page.
3. THE Frontend_Code_Generator SHALL generate a `src/components/DataTable.jsx` component that accepts an array of column definitions and an array of row data and renders an HTML table.
4. THE Frontend_Code_Generator SHALL generate a `src/components/FormField.jsx` component that renders a labeled input element and supports text, number, select, and date input types based on the entity field type.
5. THE Frontend_Code_Generator SHALL generate a `src/components/Layout.jsx` component that wraps pages with the Navbar and Sidebar and provides the main content area.

### Requirement 7: Styling Generation

**User Story:** As a developer, I want the generated frontend to include basic but clean CSS styling, so that the project looks presentable out of the box.

#### Acceptance Criteria

1. THE Frontend_Code_Generator SHALL generate CSS files for the layout, components, and pages that provide a clean, functional appearance.
2. THE generated CSS SHALL define a sidebar-plus-content layout with a fixed navbar at the top.
3. THE generated CSS SHALL style form elements, tables, buttons, and cards with consistent spacing and colors.

### Requirement 8: File Preview

**User Story:** As a developer, I want to preview all generated files before downloading, so that I can verify the output.

#### Acceptance Criteria

1. WHEN the Frontend_Code_Generator completes generation, THE Frontend_Generator_Page SHALL display all generated files in the File_Preview_Panel with a tab for each file.
2. WHEN the user clicks a file tab, THE File_Preview_Panel SHALL display the content of the selected file with syntax highlighting via a `<pre>` block.
3. THE File_Preview_Panel SHALL display the total number of generated files in the header.

### Requirement 9: ZIP Download

**User Story:** As a developer, I want to download the entire generated frontend project as a ZIP file, so that I can use it immediately.

#### Acceptance Criteria

1. WHEN the user clicks the download button and a preview exists, THE ZIP_Exporter SHALL package all generated files into a ZIP archive preserving the directory structure.
2. WHEN the ZIP archive is ready, THE ZIP_Exporter SHALL trigger a browser download with the filename `frontend-project.zip`.
3. WHILE the ZIP is being generated, THE Frontend_Generator_Page SHALL display a loading indicator on the download button.

### Requirement 10: Save to Apps Manager

**User Story:** As a developer, I want to save the generated frontend configuration to the Apps Manager, so that I can reference it later.

#### Acceptance Criteria

1. WHEN the ZIP download completes, THE Frontend_Generator_Page SHALL display a prompt asking the user to save the configuration to the Apps_Manager.
2. WHEN the user provides a name and confirms, THE Frontend_Generator_Page SHALL call `useAppsStore.saveApp` with the app name, the list of selected entity schemas, and a `frontendConfig` object containing the generation metadata.
3. WHEN the configuration is saved, THE Frontend_Generator_Page SHALL display a confirmation message.

### Requirement 11: Sidebar and Router Integration

**User Story:** As a developer, I want the Frontend Generator to be accessible from the admin panel sidebar and router, so that I can navigate to it like any other page.

#### Acceptance Criteria

1. THE Sidebar component SHALL include a navigation item for the Frontend Generator with the path `/frontend`, the label "Frontend", and an appropriate icon.
2. THE App component SHALL include a route that maps the path `/frontend` to the Frontend_Generator_Page component.

### Requirement 12: Docker Export Integration

**User Story:** As a developer, I want the generated frontend project to be compatible with the Docker Exporter's "Frontend + Backend" mode, so that I can deploy both together.

#### Acceptance Criteria

1. THE Frontend_Code_Generator SHALL generate a project structure where `npm run build` produces output in a `dist/` directory, matching the expectation of the Docker Exporter's `Dockerfile.frontend`.
2. THE Generated_Project SHALL include a `vite.config.js` that outputs the build to the `dist/` directory by default.
