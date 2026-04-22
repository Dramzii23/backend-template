# Documento de Diseño — Project Manager

## Visión General

El Project Manager introduce un nuevo módulo en el panel de administración React/Vite que permite a los usuarios crear, gestionar y alternar entre múltiples proyectos backend. Cada proyecto encapsula esquemas de entidades, configuración Docker y configuración de conexión. El módulo se implementa como un nuevo `projectStore` (Zustand) con persistencia en localStorage, una página `ProjectManager` con vistas de lista/detalle/creación, y la integración con el `Sidebar` y `App.jsx` existentes.

La arquitectura sigue los patrones ya establecidos en el panel: stores de Zustand para estado, páginas como componentes funcionales React, y `localStorage` como capa de persistencia (mismo patrón que `appsStore`).

## Arquitectura

```mermaid
graph TD
    subgraph UI["Capa UI"]
        PM[ProjectManager Page]
        SB[Sidebar]
        EG[EntityGenerator]
        DE[DockerExporter]
        FG[FrontendGenerator]
    end

    subgraph Stores["Capa de Estado (Zustand)"]
        PS[projectStore]
        ES[entityStore]
        DS[dockerStore]
        CS[connectionStore]
        FS[frontendStore]
    end

    subgraph Persistencia["Capa de Persistencia"]
        LS[(localStorage<br/>admin_projects)]
    end

    PM --> PS
    SB --> PS
    PS --> LS
    PS -->|sincroniza entidades| ES
    PS -->|sincroniza docker| DS
    PS -->|sincroniza conexión| CS
    EG -->|notifica nueva entidad| PS
    DE -->|lee contexto proyecto| PS
    FG -->|lee contexto proyecto| PS
```

### Decisiones de Diseño

1. **Store independiente (`projectStore`)**: Se crea un store separado en lugar de extender `appsStore` porque los proyectos tienen un ciclo de vida diferente (proyecto activo, sincronización con otros stores) y mezclar ambos conceptos complicaría la lógica.

2. **Sincronización unidireccional**: Cuando se activa un proyecto, `projectStore` empuja datos hacia `entityStore`, `dockerStore` y `connectionStore`. Cuando se cambia de proyecto, primero se captura el estado actual de esos stores y se guarda en el proyecto saliente.

3. **Persistencia inmediata**: Cada mutación del estado de proyectos se persiste inmediatamente en localStorage, siguiendo el patrón de `appsStore` con `saveToStorage()`.

4. **Modo independiente**: Si no hay proyecto activo, los módulos existentes operan sin cambios (modo legacy). Esto garantiza retrocompatibilidad.

## Componentes e Interfaces

### 1. `projectStore` (Zustand Store)

```javascript
// admin-panel/src/stores/projectStore.js
import { create } from 'zustand';

const STORAGE_KEY = 'admin_projects';

const useProjectStore = create((set, get) => ({
  // Estado
  projects: [],           // Array<Project>
  activeProjectId: null,  // string | null

  // Acciones CRUD
  createProject: (name) => { /* ... */ },
  deleteProject: (id) => { /* ... */ },
  updateProject: (id, updates) => { /* ... */ },

  // Selección
  setActiveProject: (id) => { /* ... */ },
  clearActiveProject: () => { /* ... */ },

  // Entidades dentro del proyecto
  addEntityToProject: (entitySchema) => { /* ... */ },
  removeEntityFromProject: (entityName) => { /* ... */ },

  // Exportación
  exportProjectAsZip: async (id) => { /* ... */ },
  exportProjectAsJson: (id) => { /* ... */ },
  importProjectFromJson: (jsonData) => { /* ... */ },

  // Persistencia
  loadProjects: () => { /* ... */ },

  // Getters derivados
  getActiveProject: () => { /* ... */ },
}));
```

### 2. `ProjectManager` (Página)

```
admin-panel/src/pages/ProjectManager.jsx
admin-panel/src/pages/ProjectManager.css
```

La página tiene tres vistas internas gestionadas por estado local:

- **Vista Lista**: Muestra todos los proyectos con nombre, fecha, cantidad de entidades. Botón de crear nuevo proyecto. Indicador visual del proyecto activo.
- **Vista Creación**: Formulario con campo de nombre y botón de crear. Validación de nombre no vacío.
- **Vista Detalle**: Muestra entidades del proyecto, configuración Docker/conexión, botones de exportar (ZIP/JSON), eliminar.

```mermaid
stateDiagram-v2
    [*] --> Lista
    Lista --> Creación: Click "Nuevo Proyecto"
    Creación --> Lista: Proyecto creado / Cancelar
    Lista --> Detalle: Click en proyecto
    Detalle --> Lista: Volver
    Detalle --> [*]: Eliminar proyecto
```

### 3. Integración con `Sidebar`

Se modifica `Sidebar.jsx` para:
- Añadir entrada `{ path: '/projects', label: 'Proyectos', icon: '📁' }` al array `menuItems`.
- Mostrar el nombre del proyecto activo debajo de la navegación cuando `activeProjectId` no es null.

### 4. Integración con `App.jsx`

Se añade la ruta:
```jsx
<Route path="/projects" element={<ProjectManager />} />
```

### 5. Funciones de Sincronización

```javascript
// Dentro de projectStore

function syncProjectToStores(project) {
  // Carga entidades del proyecto en entityStore
  // Carga dockerConfig en dockerStore
  // Carga connectionConfig en connectionStore
}

function captureCurrentState() {
  // Lee estado actual de entityStore, dockerStore, connectionStore
  // Retorna snapshot para guardar en el proyecto activo
}
```

### 6. Funciones de Serialización

```javascript
// Funciones puras para serialización/deserialización de proyectos

function serializeProject(project) {
  return JSON.stringify(project);
}

function deserializeProject(jsonString) {
  const data = JSON.parse(jsonString);
  return applyDefaults(data);
}

function applyDefaults(data) {
  return {
    id: data.id || `proj_${Date.now()}`,
    name: data.name || 'Sin nombre',
    createdAt: data.createdAt || new Date().toISOString(),
    entities: Array.isArray(data.entities) ? data.entities : [],
    dockerConfig: data.dockerConfig || null,
    connectionConfig: data.connectionConfig || null,
  };
}
```

## Modelo de Datos

### Objeto Project

```typescript
interface Project {
  id: string;              // Formato: "proj_{timestamp}"
  name: string;            // Nombre descriptivo del proyecto
  createdAt: string;       // ISO 8601 timestamp
  entities: EntitySchema[]; // Esquemas de entidades del proyecto
  dockerConfig: {          // Configuración Docker (nullable)
    mode: string;          // "backend-only" | "full-stack"
    frontendConfig: object | null;
  } | null;
  connectionConfig: {      // Configuración de conexión (nullable)
    backendUrl: string;
    framework: string;
    outputDir: string;
  } | null;
}
```

### Esquema de Entidad (existente)

```typescript
interface EntitySchema {
  entityName: string;
  fields: Field[];
}

interface Field {
  name: string;
  type: string;           // "String" | "Number" | "Boolean" | "Date" | "ObjectId" | "Array"
  required: boolean;
  default: any;
  ref: string | null;
  validations: {
    minlength: number | null;
    maxlength: number | null;
    min: number | null;
    max: number | null;
    enum: string[] | null;
    match: string | null;
  };
}
```

### Entidades Base (precargadas al crear proyecto)

```javascript
const BASE_ENTITIES = [
  {
    entityName: 'User',
    fields: [
      { name: 'username', type: 'String', required: true, validations: { minlength: 3, maxlength: 30 } },
      { name: 'email', type: 'String', required: true, validations: {} },
      { name: 'password', type: 'String', required: true, validations: { minlength: 6 } },
      { name: 'role', type: 'String', required: false, validations: { enum: ['user', 'admin'] } },
    ],
  },
  {
    entityName: 'Auth',
    fields: [
      { name: 'token', type: 'String', required: true, validations: {} },
      { name: 'userId', type: 'ObjectId', required: true, ref: 'User', validations: {} },
      { name: 'expiresAt', type: 'Date', required: true, validations: {} },
    ],
  },
];
```

### Estructura en localStorage

```json
{
  "admin_projects": [
    {
      "id": "proj_1700000000000",
      "name": "Mi API de Tareas",
      "createdAt": "2024-01-15T10:30:00.000Z",
      "entities": [ /* EntitySchema[] */ ],
      "dockerConfig": null,
      "connectionConfig": null
    }
  ]
}
```


## Propiedades de Correctitud

*Una propiedad es una característica o comportamiento que debe mantenerse verdadero en todas las ejecuciones válidas de un sistema — esencialmente, una declaración formal sobre lo que el sistema debe hacer. Las propiedades sirven como puente entre especificaciones legibles por humanos y garantías de correctitud verificables por máquinas.*

### Propiedad 1: Invariante de creación de proyecto

*Para cualquier* cadena de texto no vacía y no compuesta solo por espacios en blanco, al crear un proyecto con ese nombre, el proyecto resultante SHALL tener un `id` que coincida con el patrón `/^proj_\d+$/`, el `name` igual al nombre proporcionado, un `createdAt` con formato ISO 8601 válido, un array `entities` que contenga las entidades base (User, Auth), y el `activeProjectId` del store SHALL ser igual al `id` del nuevo proyecto.

**Validates: Requirements 1.1, 1.3, 1.4**

### Propiedad 2: Rechazo de nombres inválidos

*Para cualquier* cadena de texto vacía o compuesta enteramente por caracteres de espacio en blanco (espacios, tabs, saltos de línea), intentar crear un proyecto con ese nombre SHALL ser rechazado, y la lista de proyectos del store SHALL permanecer sin cambios.

**Validates: Requirements 1.2**

### Propiedad 3: Round-trip de serialización en localStorage

*Para cualquier* lista válida de proyectos, serializar la lista a JSON y almacenarla en localStorage bajo la clave `admin_projects`, y luego deserializarla al inicializar el store, SHALL producir una lista de proyectos equivalente a la original.

**Validates: Requirements 2.1, 2.2, 2.4, 11.1, 11.2, 11.3**

### Propiedad 4: Resiliencia de deserialización

*Para cualquier* dato almacenado en localStorage bajo la clave `admin_projects` que sea corrupto (no-JSON), vacío, o que contenga objetos de proyecto con campos obligatorios faltantes (id, name, createdAt, entities), el store SHALL inicializarse sin lanzar errores y SHALL aplicar valores por defecto apropiados para los campos faltantes o retornar una lista vacía para datos completamente inválidos.

**Validates: Requirements 2.3, 11.4**

### Propiedad 5: Ordenamiento de proyectos por fecha

*Para cualquier* lista de proyectos con diferentes valores de `createdAt`, la lista retornada por el store SHALL estar ordenada por `createdAt` en orden descendente (más recientes primero).

**Validates: Requirements 3.3**

### Propiedad 6: Sincronización de stores al activar proyecto

*Para cualquier* proyecto con esquemas de entidades, configuración Docker y configuración de conexión, al establecerlo como proyecto activo, el `entityStore` SHALL contener los esquemas de entidades del proyecto, el `dockerStore` SHALL reflejar la configuración Docker del proyecto, y el `connectionStore` SHALL reflejar la configuración de conexión del proyecto.

**Validates: Requirements 4.2, 4.3, 4.4**

### Propiedad 7: Captura de estado al cambiar de proyecto

*Para cualquier* par de proyectos A y B donde A es el proyecto activo, si se modifican los stores (entityStore, dockerStore, connectionStore) y luego se cambia al proyecto B, el proyecto A SHALL tener guardado el estado modificado de los stores tal como estaba antes del cambio.

**Validates: Requirements 4.5**

### Propiedad 8: Invariante de gestión de entidades

*Para cualquier* proyecto activo y cualquier esquema de entidad válido, añadir la entidad al proyecto SHALL incrementar la cantidad de entidades del proyecto en uno y la entidad SHALL estar presente en la lista. Análogamente, eliminar una entidad existente SHALL decrementar la cantidad en uno y la entidad SHALL no estar presente en la lista.

**Validates: Requirements 5.1, 5.2**

### Propiedad 9: Transformación de nombre a kebab-case para exportación

*Para cualquier* nombre de proyecto, el nombre del archivo de exportación SHALL ser la transformación kebab-case del nombre (minúsculas, espacios y caracteres especiales reemplazados por guiones, sin guiones consecutivos ni guiones al inicio/final).

**Validates: Requirements 6.3**

### Propiedad 10: Round-trip de exportación/importación JSON

*Para cualquier* proyecto válido, exportarlo como JSON y luego importar ese JSON SHALL crear un nuevo proyecto que contenga los mismos datos (name, entities, dockerConfig, connectionConfig) que el proyecto original, con un ID nuevo y único.

**Validates: Requirements 10.1, 10.2**

## Manejo de Errores

| Escenario | Comportamiento | UX |
|---|---|---|
| localStorage vacío o corrupto | Inicializar lista vacía, no mostrar error | Transparente para el usuario |
| Nombre de proyecto vacío/espacios | Rechazar creación, mostrar mensaje de validación | Mensaje inline bajo el campo de nombre |
| Importación de JSON inválido (no parseable) | Capturar error de `JSON.parse`, mostrar mensaje descriptivo | Banner de error con detalle |
| Importación de JSON sin campo `name` | Rechazar importación, mostrar mensaje específico | Banner de error indicando campo faltante |
| Fallo en generación de ZIP (JSZip) | Capturar error, mostrar mensaje al usuario | Banner de error con opción de reintentar |
| `QuotaExceededError` en localStorage | Capturar error, notificar al usuario que el almacenamiento está lleno | Banner de error sugiriendo eliminar proyectos |
| Eliminación de proyecto activo | Limpiar `activeProjectId`, resetear stores relacionados | Volver a vista de lista sin proyecto seleccionado |
| Campos faltantes en datos deserializados | Aplicar valores por defecto (`applyDefaults`) | Transparente para el usuario |

## Estrategia de Testing

### Librería de Property-Based Testing

Se utilizará **fast-check** (ya instalado en `devDependencies` del proyecto) con **vitest** como test runner.

### Tests de Propiedades (Property-Based Tests)

Cada propiedad de correctitud se implementará como un test de propiedad individual usando `fast-check`:

- Mínimo **100 iteraciones** por test de propiedad
- Cada test referenciará la propiedad del documento de diseño con un tag en formato:
  `Feature: project-manager, Property {N}: {título}`
- Las funciones puras del store (`serializeProject`, `deserializeProject`, `applyDefaults`, `toKebabCase`) se testearán directamente
- Para tests que involucran el store de Zustand, se creará una instancia fresca del store por iteración

### Tests Unitarios (Example-Based)

Tests unitarios para escenarios específicos y edge cases:

- Renderizado de lista vacía (3.2)
- Indicador visual de proyecto activo (4.6)
- Diálogo de confirmación de eliminación (7.1, 7.4)
- Advertencia de exportación con contenido mínimo (6.2)
- Error en generación de ZIP (6.4)
- Eliminación de proyecto activo limpia stores (7.3)
- Sidebar muestra enlace a Proyectos (8.1)
- Sidebar muestra nombre de proyecto activo (8.3)
- Modo independiente sin proyecto activo (5.4, 9.3)

### Tests de Integración

- Sincronización entre projectStore y entityStore/dockerStore/connectionStore (9.1, 9.2)
- Flujo completo: crear proyecto → añadir entidades → exportar ZIP
- Flujo completo: exportar JSON → importar JSON → verificar datos

### Estructura de Archivos de Test

```
admin-panel/src/__tests__/
  stores/
    projectStore.test.js          # Tests unitarios del store
    projectStore.properties.test.js  # Tests de propiedades (PBT)
  utils/
    projectSerializer.test.js     # Tests de serialización
```
