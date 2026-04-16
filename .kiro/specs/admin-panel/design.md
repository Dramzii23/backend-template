# Design Document: Admin Panel

## Overview

El Admin Panel es una aplicación React/Vite que actúa como interfaz gráfica de administración para el backend-template. Permite a los desarrolladores gestionar visualmente entidades, explorar APIs, conectar frontends, exportar configuraciones Docker y administrar proyectos generados.

La arquitectura sigue un modelo cliente-servidor donde el Admin Panel (React 18 + Zustand) se comunica con el Backend (Node.js/Express) a través de endpoints REST dedicados bajo `/api/admin/*`. El frontend utiliza Zustand para estado global, React Router para navegación, y Axios para comunicación HTTP. El backend extiende la aplicación Express existente con nuevos endpoints administrativos que realizan introspección de rutas, generación de código y escritura de archivos al filesystem.

### Decisiones de Diseño Clave

1. **Generación de código en el backend**: Los archivos se generan en el servidor (no en el cliente) porque el backend tiene acceso directo al filesystem y puede registrar rutas en `app.js`.
2. **Estado con Zustand**: Se elige Zustand sobre Context API por su simplicidad, rendimiento y capacidad de persistencia con middleware.
3. **localStorage para Apps Manager**: Los proyectos se persisten en el navegador ya que son configuraciones del desarrollador, no datos compartidos.
4. **Descarga como ZIP**: Las exportaciones (Docker, Client Code) se empaquetan como ZIP en el cliente usando JSZip para evitar dependencias adicionales en el backend.
5. **Introspección de rutas Express**: El endpoint `/api/admin/routes` recorre `app._router.stack` para descubrir rutas registradas dinámicamente.

## Architecture

### Diagrama de Arquitectura General

```mermaid
graph TB
    subgraph "Admin Panel (React/Vite - Puerto 5173)"
        APP[App.jsx + Router]
        NAV[Navbar]
        SB[Sidebar]
        
        subgraph "Pages"
            DASH[Dashboard]
            EG[EntityGenerator]
            AE[APIExplorer]
            CM[ConnectionManager]
            DE[DockerExporter]
            AM[AppsManager]
        end
        
        subgraph "Zustand Stores"
            HS[healthStore]
            ES[entityStore]
            AS[apiStore]
            CS[connectionStore]
            DS[dockerStore]
            AMS[appsStore]
        end
        
        subgraph "Services"
            API[adminApi.js - Axios instance]
        end
    end
    
    subgraph "Backend (Express - Puerto 3000)"
        subgraph "Admin Routes /api/admin"
            AR1[GET /routes]
            AR2[POST /generate-entity]
            AR3[GET /entities]
        end
        
        subgraph "Existing Routes"
            HR[GET /health]
            AUTH[/api/auth/*]
            USR[/api/users/*]
            TSK[/api/tasks/*]
        end
        
        subgraph "Admin Services"
            RIS[RouteIntrospectionService]
            CGS[CodeGenerationService]
        end
        
        FS[Filesystem]
    end
    
    DB[(MongoDB)]
    
    APP --> NAV
    APP --> SB
    APP --> DASH & EG & AE & CM & DE & AM
    
    DASH --> HS
    EG --> ES
    AE --> AS
    CM --> CS
    DE --> DS
    AM --> AMS
    
    HS & ES & AS --> API
    API -->|HTTP| AR1 & AR2 & AR3 & HR
    
    AR1 --> RIS
    AR2 --> CGS
    CGS --> FS
    
    HR --> DB
```

### Flujo de Comunicación

1. **Health Check**: Dashboard → `healthStore` → `GET /health` → Backend responde con estado de MongoDB y uptime.
2. **Generación de Entidad**: EntityGenerator → `entityStore` → `POST /api/admin/generate-entity` → `CodeGenerationService` escribe 7 archivos al filesystem.
3. **Exploración de API**: APIExplorer → `apiStore` → `GET /api/admin/routes` → `RouteIntrospectionService` recorre `app._router.stack`.
4. **Conexiones/Docker/Apps**: Se procesan enteramente en el cliente (generación de código, empaquetado ZIP, persistencia en localStorage).


## Components and Interfaces

### Frontend: Componentes React

#### Jerarquía de Componentes

```mermaid
graph TD
    App --> Navbar
    App --> Sidebar
    App --> RouterOutlet
    
    RouterOutlet --> Dashboard
    RouterOutlet --> EntityGenerator
    RouterOutlet --> APIExplorer
    RouterOutlet --> ConnectionManager
    RouterOutlet --> DockerExporter
    RouterOutlet --> AppsManager
    
    EntityGenerator --> SchemaForm
    EntityGenerator --> FieldEditor
    EntityGenerator --> CodePreview
    
    APIExplorer --> RouteList
    APIExplorer --> RequestBuilder
    APIExplorer --> ResponseViewer
    
    ConnectionManager --> ConnectionForm
    ConnectionManager --> CodePreviewPanel
    
    DockerExporter --> DockerModeSelector
    DockerExporter --> DockerPreview
    
    AppsManager --> AppList
    AppsManager --> AppDetail
```

#### Componentes Nuevos

| Componente | Ruta | Descripción |
|---|---|---|
| `DockerExporter` | `/docker` | Genera configuraciones Docker standalone o combinadas |
| `AppsManager` | `/apps` | Lista, detalla, importa/exporta proyectos guardados |
| `SchemaForm` | (hijo de EntityGenerator) | Formulario de definición de entidad con campos dinámicos |
| `FieldEditor` | (hijo de SchemaForm) | Editor individual de campo con tipo, validaciones, referencia |
| `CodePreview` | (hijo de EntityGenerator) | Vista previa de los 7 archivos generados con tabs |
| `RouteList` | (hijo de APIExplorer) | Lista agrupada de endpoints por recurso |
| `RequestBuilder` | (hijo de APIExplorer) | Constructor de request con params, headers, body |
| `ResponseViewer` | (hijo de APIExplorer) | Visualizador de respuesta con JSON formateado |
| `ConnectionForm` | (hijo de ConnectionManager) | Formulario de nueva conexión con selector de framework |
| `CodePreviewPanel` | (hijo de ConnectionManager) | Preview del código cliente generado |
| `DockerModeSelector` | (hijo de DockerExporter) | Selector Backend Only / Frontend + Backend |
| `DockerPreview` | (hijo de DockerExporter) | Preview de Dockerfile y docker-compose.yml |
| `AppList` | (hijo de AppsManager) | Lista de apps guardadas con acciones |
| `AppDetail` | (hijo de AppsManager) | Detalle completo de una app seleccionada |

### Frontend: Zustand Stores

#### `healthStore`
```javascript
{
  status: 'online' | 'offline' | 'checking',
  uptime: number | null,
  mongoStatus: string | null,
  serverTime: string | null,
  backendUrl: string,           // Persistido en localStorage
  entityCount: number,
  endpointCount: number,
  appCount: number,
  // Actions
  checkHealth: () => Promise<void>,
  setBackendUrl: (url: string) => void,
  startPolling: () => void,
  stopPolling: () => void,
}
```

#### `entityStore`
```javascript
{
  schema: {
    entityName: string,
    fields: Array<{
      name: string,
      type: 'String' | 'Number' | 'Boolean' | 'Date' | 'ObjectId' | 'Array',
      required: boolean,
      default: any,
      ref: string | null,        // Solo para ObjectId
      validations: {
        minlength: number | null,
        maxlength: number | null,
        min: number | null,
        max: number | null,
        enum: string[] | null,
        match: string | null,     // Regex pattern
      }
    }>
  },
  preview: Record<string, string> | null,  // filename -> contenido
  generating: boolean,
  existingEntities: string[],
  // Actions
  setEntityName: (name: string) => void,
  addField: () => void,
  updateField: (index: number, field: Partial<Field>) => void,
  removeField: (index: number) => void,
  generatePreview: () => void,
  confirmGeneration: () => Promise<void>,
  loadEntities: () => Promise<void>,
}
```

#### `apiStore`
```javascript
{
  routes: Array<{
    method: string,
    path: string,
    middlewares: string[],
    resource: string,
  }>,
  selectedRoute: object | null,
  request: {
    params: Record<string, string>,
    query: Record<string, string>,
    headers: Record<string, string>,
    body: string,
  },
  response: {
    status: number | null,
    headers: Record<string, string>,
    body: any,
    time: number | null,
  },
  jwtToken: string | null,
  loading: boolean,
  // Actions
  loadRoutes: () => Promise<void>,
  selectRoute: (route: object) => void,
  updateRequest: (field: string, value: any) => void,
  sendRequest: () => Promise<void>,
  setJwtToken: (token: string) => void,
}
```

#### `connectionStore`
```javascript
{
  connections: Array<{
    id: string,
    projectName: string,
    framework: 'react' | 'vue' | 'angular' | 'svelte' | 'vanilla',
    backendUrl: string,
    outputDir: string,
    generatedFiles: Record<string, string>,
  }>,
  currentConnection: object | null,
  // Actions
  createConnection: (config: object) => void,
  generateClientCode: () => void,
  downloadZip: () => Promise<void>,
}
```

#### `dockerStore`
```javascript
{
  mode: 'backend-only' | 'full-stack',
  frontendConfig: {
    framework: string,
    projectDir: string,
    buildCommand: string,
  } | null,
  preview: {
    dockerfile: string,
    dockerCompose: string,
    nginxConf: string | null,
    envExample: string,
  } | null,
  // Actions
  setMode: (mode: string) => void,
  setFrontendConfig: (config: object) => void,
  generatePreview: () => void,
  exportZip: () => Promise<void>,
}
```

#### `appsStore`
```javascript
{
  apps: Array<{
    id: string,
    name: string,
    createdAt: string,
    entities: Array<EntitySchema>,
    connections: Array<ConnectionConfig>,
    dockerConfig: object | null,
    status: 'active' | 'archived',
  }>,
  selectedApp: object | null,
  // Actions
  loadApps: () => void,           // Desde localStorage
  saveApp: (app: object) => void,
  deleteApp: (id: string) => void,
  exportApp: (id: string) => void,
  importApp: (json: string) => void,
  selectApp: (id: string) => void,
}
```

### Backend: Admin API Interfaces

#### Servicio Axios (adminApi.js)

```javascript
// admin-panel/src/services/adminApi.js
import axios from 'axios';

const getBaseUrl = () => localStorage.getItem('backendUrl') || 'http://localhost:3000';

const adminApi = axios.create({
  timeout: 10000,
});

// Interceptor para URL dinámica
adminApi.interceptors.request.use((config) => {
  config.baseURL = getBaseUrl();
  const token = localStorage.getItem('jwtToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default adminApi;
```

#### Endpoints del Backend

| Método | Ruta | Descripción | Request Body | Response |
|---|---|---|---|---|
| `GET` | `/health` | Estado del backend | - | `{ status, uptime, mongodb, timestamp }` |
| `GET` | `/api/admin/routes` | Lista de rutas registradas | - | `{ routes: [{ method, path, middlewares, resource }] }` |
| `POST` | `/api/admin/generate-entity` | Genera archivos de entidad | `EntitySchema` | `{ files: [{ path, content }], registered: boolean }` |
| `GET` | `/api/admin/entities` | Lista de entidades existentes | - | `{ entities: [string] }` |


### Backend: Servicios Admin

#### RouteIntrospectionService

Recorre `app._router.stack` para extraer todas las rutas registradas en Express. Agrupa por recurso basándose en el prefijo de la ruta (e.g., `/api/tasks` → `Tasks`).

```javascript
// src/services/RouteIntrospectionService.js
class RouteIntrospectionService {
  getRegisteredRoutes(app) {
    // Recorre app._router.stack
    // Extrae method, path, middleware names
    // Agrupa por resource (primer segmento después de /api/)
    // Retorna array de route objects
  }
}
```

#### CodeGenerationService

Genera los 7 archivos de una entidad siguiendo los patrones exactos de Task (Model, Repository, Service, Controller, Routes, Validators). Utiliza templates con placeholders que se reemplazan con los datos del schema.

```javascript
// src/services/CodeGenerationService.js
class CodeGenerationService {
  generateEntity(entitySchema) {
    // 1. Valida el schema
    // 2. Genera cada archivo usando templates
    // 3. Escribe archivos al filesystem
    // 4. Registra rutas en app.js
    // Retorna lista de archivos generados
  }
  
  generateModel(schema)       // → src/models/{Name}.js
  generateRepository(schema)  // → src/repositories/{Name}Repository.js
  generateService(schema)     // → src/services/{Name}Service.js
  generateController(schema)  // → src/controllers/{Name}Controller.js
  generateRoutes(schema)      // → src/routes/{name}Routes.js
  generateValidators(schema)  // → src/validators/{name}Schemas.js
  registerInApp(schema)       // → Modifica src/app.js
  
  checkConflicts(entityName)  // Verifica si ya existen archivos
}
```

#### AdminController

```javascript
// src/controllers/AdminController.js
class AdminController {
  getRoutes(req, res, next)        // GET /api/admin/routes
  generateEntity(req, res, next)   // POST /api/admin/generate-entity
  getEntities(req, res, next)      // GET /api/admin/entities
}
```

### Frontend: Generadores de Código Cliente (Client-Side)

Los generadores de código para Connection Manager y Docker Exporter se ejecutan enteramente en el frontend. Cada generador es una función pura que recibe configuración y retorna un `Record<string, string>` (filename → contenido).

#### Client Code Generators

```javascript
// admin-panel/src/generators/clientCode.js
export function generateReactCode(config, routes)    // → { 'api.js', 'useAuth.js', 'useApi.js', 'types.ts', '.env' }
export function generateVueCode(config, routes)      // → { 'api.js', 'useAuth.js', 'useApi.js', 'types.ts', '.env' }
export function generateAngularCode(config, routes)  // → { 'api.service.ts', 'auth.service.ts', 'types.ts', 'environment.ts' }
export function generateSvelteCode(config, routes)   // → { 'api.js', 'auth.js', 'types.ts', '.env' }
export function generateVanillaCode(config, routes)  // → { 'api.js', 'auth.js', 'types.ts', '.env' }
```

#### Docker Config Generators

```javascript
// admin-panel/src/generators/dockerConfig.js
export function generateBackendOnly(envVars)                    // → { Dockerfile, docker-compose.yml, .env.example }
export function generateFullStack(envVars, frontendConfig)      // → { Dockerfile, Dockerfile.frontend, docker-compose.yml, nginx.conf, .env.example }
```

#### ZIP Packaging

```javascript
// admin-panel/src/utils/zipExport.js
import JSZip from 'jszip';

export async function createZip(files: Record<string, string>): Promise<Blob>
export function downloadBlob(blob: Blob, filename: string): void
```

## Data Models

### Entity Schema (Request/Response)

```json
{
  "entityName": "Product",
  "fields": [
    {
      "name": "name",
      "type": "String",
      "required": true,
      "default": null,
      "ref": null,
      "validations": {
        "minlength": 2,
        "maxlength": 100,
        "min": null,
        "max": null,
        "enum": null,
        "match": null
      }
    },
    {
      "name": "price",
      "type": "Number",
      "required": true,
      "default": 0,
      "ref": null,
      "validations": {
        "minlength": null,
        "maxlength": null,
        "min": 0,
        "max": 999999,
        "enum": null,
        "match": null
      }
    },
    {
      "name": "category",
      "type": "String",
      "required": false,
      "default": "general",
      "ref": null,
      "validations": {
        "minlength": null,
        "maxlength": null,
        "min": null,
        "max": null,
        "enum": ["electronics", "clothing", "food", "general"],
        "match": null
      }
    },
    {
      "name": "owner",
      "type": "ObjectId",
      "required": true,
      "default": null,
      "ref": "User",
      "validations": {}
    }
  ]
}
```

### Route Introspection Response

```json
{
  "success": true,
  "data": {
    "routes": [
      {
        "method": "GET",
        "path": "/health",
        "middlewares": [],
        "resource": "Health"
      },
      {
        "method": "POST",
        "path": "/api/auth/register",
        "middlewares": ["validateRequest"],
        "resource": "Auth"
      },
      {
        "method": "GET",
        "path": "/api/tasks",
        "middlewares": ["authMiddleware"],
        "resource": "Tasks"
      }
    ]
  }
}
```

### App Entry (localStorage)

```json
{
  "id": "app_1700000000000",
  "name": "Mi Proyecto E-Commerce",
  "createdAt": "2024-01-15T10:30:00.000Z",
  "entities": [
    {
      "entityName": "Product",
      "fields": [...]
    }
  ],
  "connections": [
    {
      "projectName": "frontend-react",
      "framework": "react",
      "backendUrl": "http://localhost:3000"
    }
  ],
  "dockerConfig": {
    "mode": "full-stack",
    "frontendFramework": "react"
  },
  "status": "active"
}
```

### Health Check Response

```json
{
  "success": true,
  "data": {
    "status": "online",
    "uptime": 3600,
    "mongodb": "connected",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "entities": ["User", "Task"],
    "endpointCount": 12
  }
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: PascalCase Entity Name Validation

*For any* string, the entity name validator SHALL accept it if and only if it starts with an uppercase letter, contains only alphanumeric characters, and each word boundary starts with an uppercase letter (PascalCase format).

**Validates: Requirements 2.4**

### Property 2: camelCase Field Name Validation

*For any* string, the field name validator SHALL accept it if and only if it starts with a lowercase letter, contains only alphanumeric characters following camelCase convention, and is not one of the Mongoose reserved names (_id, __v, createdAt, updatedAt).

**Validates: Requirements 2.5**

### Property 3: Entity Code Generation Completeness

*For any* valid entity schema (valid PascalCase name and at least one valid field), the code generation function SHALL produce exactly 7 files at the correct paths: `src/models/{Name}.js`, `src/repositories/{Name}Repository.js`, `src/services/{Name}Service.js`, `src/controllers/{Name}Controller.js`, `src/routes/{name}Routes.js`, `src/validators/{name}Schemas.js`, and the app.js registration snippet.

**Validates: Requirements 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7**

### Property 4: Generated Model Preserves Schema Definition

*For any* valid entity schema, the generated Mongoose model code SHALL contain: every field name from the schema, the correct Mongoose type for each field, all specified validation constraints (minlength, maxlength, min, max, enum, match), `required: true` for fields marked required, `ref` declarations for ObjectId fields, and `timestamps: true` in the schema options.

**Validates: Requirements 2.6, 3.1**

### Property 5: Generated Joi Validators Match Schema Constraints

*For any* valid entity schema with fields that have validation constraints, the generated Joi validator code SHALL produce validation rules that mirror the schema constraints: `Joi.string().min(n)` for minlength, `Joi.string().max(n)` for maxlength, `Joi.number().min(n)` for min, `Joi.number().max(n)` for max, `Joi.string().valid(...)` for enum values, and `Joi.string().pattern(...)` for regex match.

**Validates: Requirements 3.6**

### Property 6: Route Grouping by Resource

*For any* array of route objects with paths following the pattern `/api/{resource}/...`, the grouping function SHALL produce groups where every route in a group shares the same resource prefix, and no route appears in more than one group.

**Validates: Requirements 4.1**

### Property 7: Client Code Generation Per Framework

*For any* supported framework (React, Vue, Angular, Svelte, Vanilla JS) and any non-empty array of backend routes, the client code generator SHALL produce: an API service module with HTTP methods for each route, an authentication helper module, type definitions, and an environment configuration file containing the backend URL placeholder.

**Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.6**

### Property 8: Backend-Only Docker Configuration Correctness

*For any* set of environment variable values, the backend-only Docker generator SHALL produce: a Dockerfile with multi-stage build matching the existing template, a docker-compose.yml containing exactly 2 services (backend and MongoDB) with health checks and volume mounts, and a .env.example file containing placeholders for all required environment variables (PORT, MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, CORS_ORIGIN, LOG_LEVEL, RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS).

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 9: Full-Stack Docker Configuration Correctness

*For any* frontend framework selection and valid frontend configuration (project directory, build command), the full-stack Docker generator SHALL produce: a docker-compose.yml with exactly 3 services (MongoDB, backend, frontend) with dependency ordering, a frontend Dockerfile with multi-stage build (Node.js build + Nginx serve), and an nginx.conf with proxy_pass configuration routing `/api` requests to the backend service.

**Validates: Requirements 7.2, 7.3, 7.4**

### Property 10: App Entry localStorage Round-Trip

*For any* valid app entry object (with name, entities, connections, dockerConfig, and status), saving to localStorage and then loading back SHALL produce an object deeply equal to the original.

**Validates: Requirements 8.2**

### Property 11: App Export/Import Round-Trip

*For any* valid app entry, exporting as JSON and then importing that JSON SHALL produce an app entry with all fields preserved (name, createdAt, entities, connections, dockerConfig, status).

**Validates: Requirements 8.6, 8.7**

### Property 12: Apps Sorted by Creation Date

*For any* array of app entries with distinct creation dates, the apps listing function SHALL return them sorted by createdAt in descending order (newest first).

**Validates: Requirements 8.3**

### Property 13: Active Navigation Matches Route

*For any* valid route path in the application (/, /connections, /generator, /api, /docker, /apps), the sidebar navigation SHALL mark exactly one nav item as active, and that item's path SHALL equal the current route path.

**Validates: Requirements 9.2**


## Error Handling

### Frontend (Admin Panel)

| Escenario | Comportamiento |
|---|---|
| Backend no disponible (health check falla) | Mostrar estado "Offline" con indicador visual rojo y botón "Reintentar". Deshabilitar operaciones que requieren backend (generación de entidad, carga de rutas). |
| Timeout en request (>5s) | Cancelar request via AbortController, mostrar mensaje de timeout, ofrecer reintento. |
| Error 409 en generación de entidad | Mostrar diálogo de confirmación listando archivos en conflicto. El usuario decide si sobreescribir o cancelar. |
| Error 400 en validación de schema | Mostrar errores de validación inline junto a cada campo del formulario. |
| Error 500 del backend | Mostrar notificación de error genérica con el mensaje del servidor. Loguear detalles en consola. |
| Error de red (sin conexión) | Detectar via `navigator.onLine` y Axios interceptor. Mostrar banner de "Sin conexión" persistente. |
| localStorage lleno | Capturar `QuotaExceededError` al guardar apps. Notificar al usuario que debe eliminar apps antiguas. |
| JSON inválido en importación de app | Validar estructura antes de guardar. Mostrar error descriptivo indicando qué campos faltan o son inválidos. |
| URL de backend inválida | Validar formato de URL antes de guardar en settings. Mostrar error si no es una URL HTTP(S) válida. |

### Backend (Admin Endpoints)

| Escenario | Código HTTP | Respuesta |
|---|---|---|
| Schema de entidad inválido (nombre no PascalCase, campos vacíos) | 400 | `{ success: false, message: "Validation failed", details: [...] }` |
| Entidad ya existe (archivos en conflicto) | 409 | `{ success: false, message: "Entity already exists", details: { conflicts: ["src/models/Product.js", ...] } }` |
| Error de escritura al filesystem | 500 | `{ success: false, message: "Failed to write files" }` |
| Ruta admin accedida desde origen no autorizado | 403 | Bloqueado por CORS middleware |
| Error interno en introspección de rutas | 500 | `{ success: false, message: "Failed to introspect routes" }` |

### Estrategia de Axios Interceptors

```javascript
// Interceptor de respuesta global
adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      // Timeout
      return Promise.reject({ type: 'TIMEOUT', message: 'Request timed out' });
    }
    if (!error.response) {
      // Network error
      return Promise.reject({ type: 'NETWORK', message: 'Backend unreachable' });
    }
    // Server error - pass through
    return Promise.reject(error.response.data);
  }
);
```

## Testing Strategy

### Enfoque Dual de Testing

El proyecto utiliza dos estrategias complementarias:

1. **Unit Tests (ejemplo)**: Verifican comportamientos específicos, edge cases y condiciones de error con ejemplos concretos.
2. **Property-Based Tests**: Verifican propiedades universales que deben cumplirse para TODOS los inputs válidos, usando generación aleatoria de datos.

### Property-Based Testing

**Librería**: [fast-check](https://github.com/dubzzz/fast-check) para JavaScript/TypeScript.

**Configuración**:
- Mínimo 100 iteraciones por property test
- Cada test debe referenciar su propiedad del documento de diseño
- Formato de tag: `Feature: admin-panel, Property {number}: {property_text}`

**Properties a implementar** (ver sección Correctness Properties):
- Property 1: PascalCase entity name validation
- Property 2: camelCase field name validation
- Property 3: Entity code generation completeness (7 files)
- Property 4: Generated model preserves schema definition
- Property 5: Generated Joi validators match schema constraints
- Property 6: Route grouping by resource
- Property 7: Client code generation per framework
- Property 8: Backend-only Docker configuration correctness
- Property 9: Full-stack Docker configuration correctness
- Property 10: App entry localStorage round-trip
- Property 11: App export/import round-trip
- Property 12: Apps sorted by creation date
- Property 13: Active navigation matches route

### Unit Tests (Ejemplo)

| Área | Tests |
|---|---|
| Health Check | Dashboard muestra "Online" con mock exitoso; muestra "Offline" con mock fallido; polling cada 30s con fake timers |
| Entity Generator UI | Formulario renderiza campos; ObjectId muestra selector de referencia; preview muestra 7 tabs |
| API Explorer UI | Seleccionar endpoint muestra request builder; JWT auto-popula header; error response muestra highlighting |
| Connection Manager UI | Formulario muestra campos requeridos; URL inalcanzable muestra warning |
| Docker Exporter UI | Modo backend-only muestra preview; modo full-stack muestra formulario frontend |
| Apps Manager UI | Delete pide confirmación; lista vacía muestra mensaje |
| Backend Admin Endpoints | GET /api/admin/routes retorna rutas conocidas; POST /api/admin/generate-entity con schema válido retorna 200; schema inválido retorna 400; entidad existente retorna 409 |

### Integration Tests

| Área | Tests |
|---|---|
| Entity Generation E2E | Enviar schema → verificar 7 archivos escritos → verificar rutas registradas en app.js |
| Route Introspection | Registrar rutas conocidas → GET /api/admin/routes → verificar todas aparecen |
| Health Check E2E | Backend corriendo → GET /health → verificar uptime y MongoDB status |

### Estructura de Archivos de Test

```
admin-panel/
  src/
    __tests__/
      generators/
        clientCode.test.js        # Properties 7
        dockerConfig.test.js      # Properties 8, 9
        entityCode.test.js        # Properties 3, 4, 5
      utils/
        validators.test.js        # Properties 1, 2
        appsStorage.test.js       # Properties 10, 11, 12
      components/
        Sidebar.test.js           # Property 13
        APIExplorer.test.js       # Property 6
      pages/
        Dashboard.test.js         # Unit tests
        EntityGenerator.test.js   # Unit tests
        ...

src/
  __tests__/
    services/
      CodeGenerationService.test.js    # Integration tests
      RouteIntrospectionService.test.js # Integration tests
    controllers/
      AdminController.test.js          # Integration tests
```
