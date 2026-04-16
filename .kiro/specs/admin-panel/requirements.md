# Requirements Document

## Introduction

El Admin Panel es una interfaz gráfica (React/Vite) que actúa como capa intermediaria entre el usuario y el backend-template. Permite gestionar visualmente la configuración del backend, generar entidades siguiendo el proceso de 7 pasos (Model → Repository → Service → Controller → Routes → Validators → Registro en app.js), explorar y probar endpoints, conectar cualquier frontend al backend generando código cliente, exportar configuraciones Docker, y administrar proyectos/apps generados.

## Glossary

- **Admin_Panel**: Aplicación React/Vite que sirve como interfaz gráfica de administración del backend-template.
- **Backend_API**: Servidor Node.js/Express que expone endpoints REST y al cual el Admin_Panel se conecta vía HTTP.
- **Dashboard**: Página principal del Admin_Panel que muestra estadísticas y acciones rápidas del estado del backend.
- **Connection_Manager**: Módulo del Admin_Panel que gestiona la conexión de frontends externos al backend y genera código cliente.
- **Entity_Generator**: Módulo del Admin_Panel que permite crear entidades visualmente, generando los 7 archivos de la arquitectura por capas (Model, Repository, Service, Controller, Routes, Validators, registro en app.js).
- **API_Explorer**: Módulo del Admin_Panel que descubre, lista y permite probar todos los endpoints disponibles en el Backend_API.
- **Docker_Exporter**: Módulo del Admin_Panel que genera configuraciones Docker (Dockerfile y docker-compose.yml) para despliegue standalone del backend o combinado con un frontend.
- **Apps_Manager**: Módulo del Admin_Panel que permite guardar, listar y gestionar proyectos/apps generados por el usuario.
- **Entity_Schema**: Definición visual de una entidad que incluye nombre, campos (nombre, tipo, validaciones) y relaciones.
- **Client_Code**: Código generado automáticamente (servicios API, hooks de autenticación, tipos) para conectar un frontend al Backend_API.
- **Layered_Architecture**: Patrón arquitectónico del backend con capas: Controllers → Services → Repositories → Models.
- **Health_Check**: Endpoint `/health` del Backend_API que reporta estado de conexión y disponibilidad.

## Requirements

### Requirement 1: Backend Connection and Health Monitoring

**User Story:** As a developer, I want the Admin Panel to connect to the backend API and display its health status, so that I can verify the backend is running before performing operations.

#### Acceptance Criteria

1. WHEN the Admin_Panel loads, THE Dashboard SHALL send an HTTP GET request to the Backend_API Health_Check endpoint and display the connection status (online/offline).
2. WHILE the Admin_Panel is active, THE Dashboard SHALL poll the Backend_API Health_Check endpoint every 30 seconds and update the displayed connection status.
3. WHEN the Backend_API responds to the Health_Check request, THE Dashboard SHALL display the backend uptime, MongoDB connection status, and server timestamp.
4. IF the Backend_API Health_Check request fails or times out after 5 seconds, THEN THE Dashboard SHALL display an "Offline" status with a visual error indicator and a "Retry" button.
5. WHEN the user provides a backend URL in the Admin_Panel settings, THE Admin_Panel SHALL persist the URL in browser localStorage and use the persisted URL for all subsequent Backend_API requests.
6. WHEN the Dashboard loads successfully, THE Dashboard SHALL display summary statistics including the count of registered entities, the count of available endpoints, and the count of saved apps.

### Requirement 2: Entity Generator - Schema Definition

**User Story:** As a developer, I want to visually define entity schemas with fields, types, and validations, so that I can generate backend code without writing it manually.

#### Acceptance Criteria

1. WHEN the user navigates to the Entity_Generator page, THE Entity_Generator SHALL display a form with an entity name input field and a dynamic list of field definitions.
2. WHEN the user adds a field to the Entity_Schema, THE Entity_Generator SHALL provide inputs for: field name, data type (String, Number, Boolean, Date, ObjectId, Array), required flag, default value, and validation constraints (minlength, maxlength, min, max, enum values, regex pattern).
3. WHEN the user selects ObjectId as the field data type, THE Entity_Generator SHALL display a reference model selector populated with existing entity names (including User and Task).
4. WHEN the user enters an entity name, THE Entity_Generator SHALL validate that the name uses PascalCase format and contains only alphanumeric characters.
5. WHEN the user enters a field name, THE Entity_Generator SHALL validate that the name uses camelCase format and does not conflict with Mongoose reserved field names (\_id, \_\_v, createdAt, updatedAt).
6. THE Entity_Generator SHALL include timestamps (createdAt, updatedAt) automatically for every generated entity without requiring user input.
7. WHEN the user clicks "Preview" on a completed Entity_Schema, THE Entity_Generator SHALL display a read-only preview of all 7 files that will be generated (Model, Repository, Service, Controller, Routes, Validators, app.js registration).

### Requirement 3: Entity Generator - Code Generation

**User Story:** As a developer, I want the Entity Generator to produce all 7 backend layer files from my schema definition, so that I can add new functionality to the backend following the established architecture.

#### Acceptance Criteria

1. WHEN the user confirms entity generation, THE Entity_Generator SHALL generate a Mongoose model file at `src/models/{EntityName}.js` with the schema fields, types, validations, and references defined in the Entity_Schema.
2. WHEN the user confirms entity generation, THE Entity_Generator SHALL generate a repository file at `src/repositories/{EntityName}Repository.js` with CRUD methods (create, findAll, findById, update, delete) following the existing TaskRepository pattern.
3. WHEN the user confirms entity generation, THE Entity_Generator SHALL generate a service file at `src/services/{EntityName}Service.js` with business logic methods that delegate to the repository, following the existing TaskService pattern.
4. WHEN the user confirms entity generation, THE Entity_Generator SHALL generate a controller file at `src/controllers/{EntityName}Controller.js` with HTTP handler methods (create, getAll, getById, update, delete) following the existing TaskController pattern.
5. WHEN the user confirms entity generation, THE Entity_Generator SHALL generate a routes file at `src/routes/{entityName}Routes.js` with Express router definitions including authMiddleware and Joi validation schemas for create and update operations.
6. WHEN the user confirms entity generation, THE Entity_Generator SHALL generate a validator file at `src/validators/{entityName}Schemas.js` with Joi validation schemas derived from the Entity_Schema field constraints.
7. WHEN the user confirms entity generation, THE Entity_Generator SHALL append a route registration line (`app.use('/api/{entityNamePlural}', {entityName}Routes)`) and the corresponding require statement to `src/app.js`.
8. WHEN the Entity_Generator writes files to the filesystem, THE Entity_Generator SHALL send the generated file contents to the Backend_API via a dedicated code-generation endpoint, and the Backend_API SHALL write the files to disk.
9. IF a file already exists at the target path during entity generation, THEN THE Entity_Generator SHALL warn the user and require explicit confirmation before overwriting.

### Requirement 4: API Explorer

**User Story:** As a developer, I want to discover and test all available backend endpoints from the Admin Panel, so that I can verify API behavior without external tools.

#### Acceptance Criteria

1. WHEN the user navigates to the API_Explorer page, THE API_Explorer SHALL retrieve the list of registered routes from the Backend_API and display them grouped by resource (e.g., Auth, Users, Tasks).
2. THE API_Explorer SHALL display for each endpoint: the HTTP method (GET, POST, PUT, DELETE), the URL path, whether authentication is required, and the expected request body schema.
3. WHEN the user selects an endpoint in the API_Explorer, THE API_Explorer SHALL display a request builder form with editable fields for URL parameters, query parameters, request headers (including Authorization), and request body (JSON editor).
4. WHEN the user clicks "Send Request" on a configured endpoint, THE API_Explorer SHALL execute the HTTP request against the Backend_API and display the response status code, response headers, response body (formatted JSON), and response time in milliseconds.
5. IF the Backend_API returns an error response (status code 400 or above), THEN THE API_Explorer SHALL display the error response body with syntax highlighting and the corresponding error code.
6. WHEN the user has a valid JWT token stored in the Admin_Panel, THE API_Explorer SHALL auto-populate the Authorization header with the stored Bearer token for protected endpoints.
7. WHEN a new entity is generated via the Entity_Generator, THE API_Explorer SHALL include the new entity endpoints in the route listing upon the next route refresh.

### Requirement 5: Connection Manager - Frontend Connection

**User Story:** As a developer, I want to connect any frontend framework to the backend by generating client code, so that I can integrate frontends without manually writing API service layers.

#### Acceptance Criteria

1. WHEN the user creates a new connection in the Connection_Manager, THE Connection_Manager SHALL prompt for: project name, frontend framework (React, Vue, Angular, Svelte, Vanilla JS), the backend URL, and the target output directory path.
2. WHEN the user selects a frontend framework and confirms the connection, THE Connection_Manager SHALL generate Client_Code including: an API service module with Axios HTTP methods for each registered Backend_API endpoint, an authentication helper module with login, register, logout, and token management functions, and TypeScript type definitions for all request/response schemas.
3. WHEN the Connection_Manager generates Client_Code for React, THE Connection_Manager SHALL produce custom hooks (useAuth, useApi) using React patterns with useState and useEffect.
4. WHEN the Connection_Manager generates Client_Code for Vue, THE Connection_Manager SHALL produce composables (useAuth, useApi) using Vue 3 Composition API patterns.
5. WHEN the Connection_Manager generates Client_Code for Angular, THE Connection_Manager SHALL produce injectable services (AuthService, ApiService) using Angular dependency injection patterns.
6. THE Connection_Manager SHALL generate an environment configuration file template with the backend URL placeholder for the selected frontend framework.
7. WHEN the user clicks "Download" on a generated connection, THE Connection_Manager SHALL package the generated Client_Code files into a downloadable ZIP archive.
8. IF the backend URL provided in the connection configuration is unreachable, THEN THE Connection_Manager SHALL display a warning indicating the backend is not accessible but still allow code generation to proceed.

### Requirement 6: Docker Export - Standalone Backend

**User Story:** As a developer, I want to export my adapted backend as a Docker configuration, so that I can deploy the backend independently with all generated entities included.

#### Acceptance Criteria

1. WHEN the user navigates to the Docker_Exporter and selects "Backend Only" mode, THE Docker_Exporter SHALL generate a Dockerfile based on the existing backend Dockerfile template, including all generated entity files.
2. WHEN the user selects "Backend Only" mode, THE Docker_Exporter SHALL generate a docker-compose.yml with services for the backend application and MongoDB, including health checks, volume mounts, and network configuration.
3. WHEN the Docker_Exporter generates configuration files, THE Docker_Exporter SHALL include environment variable placeholders for: PORT, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN, LOG_LEVEL, RATE_LIMIT_WINDOW_MS, and RATE_LIMIT_MAX_REQUESTS.
4. WHEN the user clicks "Export" on the generated Docker configuration, THE Docker_Exporter SHALL package the Dockerfile, docker-compose.yml, and a .env.example file into a downloadable ZIP archive.
5. THE Docker_Exporter SHALL display a preview of the generated Dockerfile and docker-compose.yml content before the user confirms the export.

### Requirement 7: Docker Export - Frontend + Backend Combined

**User Story:** As a developer, I want to export a combined Docker setup for both frontend and backend, so that I can deploy the full stack as a single orchestrated environment.

#### Acceptance Criteria

1. WHEN the user selects "Frontend + Backend" mode in the Docker_Exporter, THE Docker_Exporter SHALL prompt for the frontend framework type, the frontend project directory path, and the frontend build command.
2. WHEN the user confirms the combined export configuration, THE Docker_Exporter SHALL generate a multi-service docker-compose.yml with services for: MongoDB, the backend application, and the frontend application, including inter-service networking and dependency ordering.
3. WHEN the Docker_Exporter generates the frontend service configuration, THE Docker_Exporter SHALL generate a frontend Dockerfile using a multi-stage build (Node.js build stage and Nginx serve stage) appropriate for the selected frontend framework.
4. WHEN the Docker_Exporter generates the combined configuration, THE Docker_Exporter SHALL configure the frontend service to proxy API requests to the backend service via the Docker network.
5. WHEN the user clicks "Export" on the combined Docker configuration, THE Docker_Exporter SHALL package all generated Docker files (backend Dockerfile, frontend Dockerfile, docker-compose.yml, nginx.conf, .env.example) into a downloadable ZIP archive.

### Requirement 8: Apps Manager

**User Story:** As a developer, I want to save and manage my generated projects in an Apps section, so that I can track what I have built and revisit previous configurations.

#### Acceptance Criteria

1. WHEN the user generates an entity, creates a connection, or exports a Docker configuration, THE Apps_Manager SHALL prompt the user to save the operation as a named app entry.
2. THE Apps_Manager SHALL persist app entries in browser localStorage with the following data: app name, creation date, list of generated entities, list of frontend connections, Docker export configuration, and a status indicator (active/archived).
3. WHEN the user navigates to the Apps_Manager page, THE Apps_Manager SHALL display a list of all saved app entries sorted by creation date (newest first), showing the app name, creation date, entity count, and connection count.
4. WHEN the user selects an app entry from the list, THE Apps_Manager SHALL display the full details of the app including all generated entities with their field definitions, all frontend connections with their framework type, and the Docker export configuration.
5. WHEN the user clicks "Delete" on an app entry, THE Apps_Manager SHALL request confirmation and upon confirmation remove the app entry from localStorage.
6. WHEN the user clicks "Export" on an app entry, THE Apps_Manager SHALL generate a JSON file containing the complete app configuration and trigger a browser download.
7. WHEN the user imports a JSON app configuration file, THE Apps_Manager SHALL validate the JSON structure and add the imported app entry to the saved apps list.

### Requirement 9: Navigation and Layout

**User Story:** As a developer, I want a clear and responsive navigation structure in the Admin Panel, so that I can access all features efficiently.

#### Acceptance Criteria

1. THE Admin_Panel SHALL display a persistent sidebar navigation with links to: Dashboard, Connection Manager, Entity Generator, API Explorer, Docker Export, and Apps.
2. THE Admin_Panel SHALL highlight the currently active navigation item in the sidebar based on the current route path.
3. WHEN the user clicks the menu toggle button in the Navbar, THE Admin_Panel SHALL collapse or expand the sidebar, and the main content area SHALL adjust its width accordingly.
4. THE Admin_Panel SHALL display the application title "Backend Template Admin" and the current version number in the Navbar.
5. WHILE the Admin_Panel is performing an asynchronous operation (API call, file generation, export), THE Admin_Panel SHALL display a loading indicator in the relevant section to communicate progress to the user.

### Requirement 10: Backend API - Admin Endpoints

**User Story:** As a developer, I want the backend to expose admin-specific endpoints, so that the Admin Panel can perform code generation and route introspection operations.

#### Acceptance Criteria

1. THE Backend_API SHALL expose a GET `/api/admin/routes` endpoint that returns a JSON array of all registered Express routes, including the HTTP method, URL path, and middleware names for each route.
2. THE Backend_API SHALL expose a POST `/api/admin/generate-entity` endpoint that accepts an Entity_Schema JSON payload and writes the 7 generated files (Model, Repository, Service, Controller, Routes, Validators) to the filesystem and registers the routes in app.js.
3. THE Backend_API SHALL expose a GET `/api/admin/entities` endpoint that returns a JSON array of all entity names currently registered in the backend (derived from files in the `src/models/` directory).
4. IF the POST `/api/admin/generate-entity` endpoint receives an Entity_Schema with an entity name that already has existing files, THEN THE Backend_API SHALL return a 409 Conflict response with a list of conflicting file paths.
5. THE Backend_API SHALL restrict all `/api/admin/*` endpoints to requests originating from the Admin_Panel by validating the request origin against the configured CORS_ORIGIN.
