# Requirements Document

## Introduction

The admin panel currently offers three separate export features: a Project ZIP (manifest only), a Frontend Generator ZIP (frontend code only), and a Docker Exporter ZIP (Docker config only). Users must manually combine these outputs to get a runnable project. This feature introduces a single "Export Full Project" action in the ProjectManager detail view that generates one ZIP file containing all backend code, frontend code, Docker configuration, and a README — ready to run with `docker-compose up`.

## Glossary

- **Export_Service**: The client-side module (`admin-panel/src/services/exportService.js`) responsible for orchestrating the full project export by invoking the entity code generators, frontend generator, and Docker config generator, then assembling the output into a single ZIP file.
- **ProjectManager_View**: The React component (`admin-panel/src/pages/ProjectManager.jsx`) that renders the project detail view where the export button and mode selector are displayed.
- **Entity_Code_Generator**: The set of template functions in `entityStore.js` (`generateModelTemplate`, `generateRepositoryTemplate`, `generateServiceTemplate`, `generateControllerTemplate`, `generateRoutesTemplate`, `generateValidatorsTemplate`) that produce the 7 backend layer files for a given entity schema.
- **Frontend_Generator**: The `generateFrontendProject` function in `admin-panel/src/generators/frontendCode.js` that produces a complete React/Vite project from entity schemas.
- **Docker_Generator**: The `generateBackendOnly` and `generateFullStack` functions in `admin-panel/src/generators/dockerConfig.js` that produce Docker configuration files.
- **ZIP_Utility**: The `createZip` and `downloadBlob` functions in `admin-panel/src/utils/zipExport.js` used to create and download ZIP blobs.
- **Export_Mode**: A user-selectable option that determines the scope of the export: "Backend Only" (backend code + Docker) or "Full Stack" (backend code + frontend code + Docker).
- **Base_Files**: The foundational backend files that are not entity-specific: `server.js`, `package.json`, `src/app.js`, `src/config/database.js`, `src/config/logger.js`, `src/middleware/auth.js`, `src/middleware/errorHandler.js`, `src/middleware/validator.js`, `src/utils/AppError.js`, `src/utils/responses.js`, and `.env.example`.
- **App_Registration_File**: The generated `src/app.js` file that imports and registers all entity routes with the Express application.
- **Project_Entity**: An entity stored in `project.entities` with `{ entityName, fields }` format, excluding the "Auth" entity which has no standalone CRUD routes.

## Requirements

### Requirement 1: Export Mode Selection

**User Story:** As an admin panel user, I want to choose between "Backend Only" and "Full Stack" export modes, so that I can export only what I need for my deployment scenario.

#### Acceptance Criteria

1. WHEN the ProjectManager_View renders the project detail view, THE ProjectManager_View SHALL display an Export_Mode selector with two options: "Backend Only" and "Full Stack".
2. THE ProjectManager_View SHALL default the Export_Mode selector to "Full Stack".
3. WHEN the user selects "Backend Only", THE ProjectManager_View SHALL indicate that the export will include backend code and Docker configuration without frontend code.
4. WHEN the user selects "Full Stack", THE ProjectManager_View SHALL indicate that the export will include backend code, frontend code, and Docker configuration.

### Requirement 2: Export Full Project Button

**User Story:** As an admin panel user, I want a prominent "Export Full Project" button in the project detail view, so that I can generate a complete runnable project with one click.

#### Acceptance Criteria

1. WHEN the ProjectManager_View renders the project detail view, THE ProjectManager_View SHALL display an "Export Full Project" button visually distinct from the existing "Export ZIP" and "Export JSON" buttons.
2. WHEN the user clicks the "Export Full Project" button, THE Export_Service SHALL generate a ZIP file according to the selected Export_Mode.
3. WHILE the Export_Service is generating the ZIP file, THE ProjectManager_View SHALL display a loading indicator on the "Export Full Project" button and disable the button to prevent duplicate clicks.
4. WHEN the ZIP generation completes, THE ProjectManager_View SHALL trigger a browser download of the ZIP file with the filename `{project-name-kebab}-full.zip`.
5. IF the ZIP generation fails, THEN THE ProjectManager_View SHALL display an error message describing the failure.

### Requirement 3: Backend Entity Code Generation

**User Story:** As an admin panel user, I want the export to include all 7 backend layer files for each entity in my project, so that the exported backend is complete and functional.

#### Acceptance Criteria

1. WHEN the Export_Service generates backend code, THE Export_Service SHALL invoke the Entity_Code_Generator for each Project_Entity (excluding entities named "Auth") to produce 6 files per entity: model, repository, service, controller, routes, and validators.
2. THE Export_Service SHALL place each generated entity file in the correct directory path within the ZIP: `src/models/{EntityName}.js`, `src/repositories/{EntityName}Repository.js`, `src/services/{EntityName}Service.js`, `src/controllers/{EntityName}Controller.js`, `src/routes/{camelCaseName}Routes.js`, `src/validators/{camelCaseName}Schemas.js`.
3. WHEN the Export_Service generates backend code for a project with N non-Auth entities, THE Export_Service SHALL produce exactly 6 × N entity-specific files.

### Requirement 4: App Registration File Generation

**User Story:** As an admin panel user, I want the exported `src/app.js` to automatically register all entity routes, so that the backend works without manual route wiring.

#### Acceptance Criteria

1. WHEN the Export_Service generates the App_Registration_File, THE Export_Service SHALL produce a complete `src/app.js` that imports and registers routes for every Project_Entity (excluding "Auth") using the pattern `app.use('/api/{pluralCamelCase}', {camelCase}Routes)`.
2. THE App_Registration_File SHALL include the standard Express middleware setup: helmet, CORS, rate limiting, body parser, and request logging.
3. THE App_Registration_File SHALL include the built-in routes for health check (`/health`) and authentication (`/api/auth`).
4. THE App_Registration_File SHALL include the error handling middleware (notFoundHandler and errorHandler) registered after all routes.

### Requirement 5: Base Files Inclusion

**User Story:** As an admin panel user, I want the export to include all foundational backend files, so that the project runs without missing dependencies or configuration.

#### Acceptance Criteria

1. WHEN the Export_Service generates the ZIP, THE Export_Service SHALL include the following Base_Files with content matching the backend template: `server.js`, `package.json`, `src/config/database.js`, `src/config/logger.js`, `src/middleware/auth.js`, `src/middleware/errorHandler.js`, `src/middleware/validator.js`, `src/utils/AppError.js`, `src/utils/responses.js`.
2. THE Export_Service SHALL include a `.env.example` file with all required environment variables: PORT, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN, LOG_LEVEL, RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS.
3. THE Export_Service SHALL include a `package.json` that lists all runtime dependencies required by the backend template: express, mongoose, cors, helmet, dotenv, jsonwebtoken, bcryptjs, joi, express-rate-limit, winston.

### Requirement 6: Frontend Code Inclusion

**User Story:** As an admin panel user, I want the "Full Stack" export to include a complete React/Vite frontend project, so that I have a working UI for my entities out of the box.

#### Acceptance Criteria

1. WHEN the Export_Mode is "Full Stack", THE Export_Service SHALL invoke the Frontend_Generator with the project's entities (excluding entities named "Auth") and a default backend URL of `http://localhost:3000`.
2. THE Export_Service SHALL place all frontend files under the `frontend/` directory within the ZIP.
3. WHEN the Export_Mode is "Backend Only", THE Export_Service SHALL NOT include any frontend files in the ZIP.

### Requirement 7: Docker Configuration Inclusion

**User Story:** As an admin panel user, I want the export to include Docker configuration files matching the selected mode, so that I can deploy the project with `docker-compose up`.

#### Acceptance Criteria

1. WHEN the Export_Mode is "Backend Only", THE Export_Service SHALL invoke the Docker_Generator `generateBackendOnly` function and include the resulting files (Dockerfile, docker-compose.yml, .env.example) at the root of the ZIP.
2. WHEN the Export_Mode is "Full Stack", THE Export_Service SHALL invoke the Docker_Generator `generateFullStack` function with `frontendConfig` set to `{ framework: 'react', projectDir: './frontend', buildCommand: 'npm run build' }` and include the resulting files (Dockerfile, Dockerfile.frontend, docker-compose.yml, nginx.conf, .env.example) at the root of the ZIP.
3. THE Export_Service SHALL merge the Docker-generated `.env.example` with the backend `.env.example` so that only one `.env.example` file exists in the ZIP without duplicate entries.

### Requirement 8: README Generation

**User Story:** As an admin panel user, I want the export to include a README explaining how to run the project, so that anyone receiving the ZIP can get started quickly.

#### Acceptance Criteria

1. THE Export_Service SHALL generate a `README.md` file at the root of the ZIP.
2. THE README.md SHALL include the project name as the title.
3. THE README.md SHALL include a list of entities in the project with their field counts.
4. THE README.md SHALL include instructions for running the project with Docker (`docker-compose up`).
5. WHEN the Export_Mode is "Full Stack", THE README.md SHALL include instructions for running the frontend independently (`cd frontend && npm install && npm run dev`).
6. THE README.md SHALL include instructions for running the backend without Docker (install dependencies, configure `.env`, start with `node server.js`).

### Requirement 9: ZIP Folder Structure

**User Story:** As an admin panel user, I want the exported ZIP to have a clean, organized folder structure, so that the project is easy to navigate and deploy.

#### Acceptance Criteria

1. WHEN the Export_Mode is "Backend Only", THE Export_Service SHALL produce a ZIP with the following top-level structure: `server.js`, `package.json`, `.env.example`, `Dockerfile`, `docker-compose.yml`, `README.md`, and a `src/` directory containing all backend code organized by layer (models, repositories, services, controllers, routes, validators, middleware, config, utils).
2. WHEN the Export_Mode is "Full Stack", THE Export_Service SHALL produce a ZIP with the same backend structure as "Backend Only" plus: a `frontend/` directory containing the complete React/Vite project, `Dockerfile.frontend` and `nginx.conf` at the root.
3. THE Export_Service SHALL NOT include any empty directories in the ZIP.

### Requirement 10: Internationalization Support

**User Story:** As an admin panel user, I want all new UI labels for the export feature to be available in both English and Spanish, so that the feature is consistent with the existing bilingual interface.

#### Acceptance Criteria

1. WHEN the Export_Service feature is implemented, THE translations file SHALL include English translations for all new UI labels under the `en` locale: export mode selector labels, "Export Full Project" button text, loading state text, and error messages.
2. WHEN the Export_Service feature is implemented, THE translations file SHALL include Spanish translations for all new UI labels under the `es` locale matching the English labels.
3. THE ProjectManager_View SHALL use the `useTranslation` hook for all new user-facing text, using no hardcoded strings.

### Requirement 11: Auth Entity Handling

**User Story:** As an admin panel user, I want the export to include the User entity with its authentication routes, so that the project has a working auth system without duplicating the Auth entity as a standalone CRUD.

#### Acceptance Criteria

1. WHEN the Export_Service generates entity code, THE Export_Service SHALL generate the full 6 backend layer files for the "User" entity.
2. THE Export_Service SHALL NOT generate standalone CRUD files for the "Auth" entity, since authentication is handled by the built-in auth routes in the App_Registration_File.
3. WHEN the Frontend_Generator is invoked, THE Export_Service SHALL pass entities excluding "Auth" to avoid generating CRUD pages for authentication tokens.
