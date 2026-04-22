# Documento de Diseño — Mejoras UX del Panel de Administración

## Visión General

Este documento describe el diseño técnico para corregir bugs críticos y mejorar la experiencia de usuario del panel de administración React/Vite. Los cambios abarcan 9 áreas: corrección del crash en el Generador de Frontend, menú contextual de proyecto, grupos colapsables en API Explorer, limpieza de estado entre proyectos, auto-generación de body templates, guías contextuales en ConnectionManager, onboarding en Dashboard, clarificación del flujo Frontend↔Conexión, y visibilidad de nombres de entidad.

Todos los cambios son exclusivamente en el frontend (`admin-panel/src/`). No se requieren cambios en el backend.

## Arquitectura

La aplicación sigue una arquitectura basada en:
- **React + Vite** como framework de UI
- **Zustand** para gestión de estado (stores independientes)
- **React Router** para navegación
- **Axios** para comunicación con el backend

```mermaid
graph TD
    subgraph Stores
        PS[projectStore]
        FS[frontendStore]
        AS[apiStore]
        HS[healthStore]
    end

    subgraph Pages
        D[Dashboard]
        FG[FrontendGenerator]
        CM[ConnectionManager]
        AE[APIExplorer]
    end

    subgraph Components
        SB[Sidebar + ProjectContextMenu]
        ES[EntitySelector]
        RL[RouteList]
        RB[RequestBuilder]
    end

    PS --> SB
    PS --> D
    PS --> FG
    FS --> FG
    FS --> ES
    AS --> AE
    AS --> RL
    AS --> RB
    HS --> D

    PS -.->|setActiveProject/clear| AS
```

### Decisiones de Diseño

1. **Filtrado de Auth en el punto de entrada**: Se filtra "Auth" al mapear entidades del proyecto al frontendStore en `FrontendGenerator.jsx`, no en el store, para mantener la integridad de los datos del proyecto.
2. **Limpieza de apiStore desde projectStore**: Se importa `useApiStore` en `projectStore.js` y se resetea en `setActiveProject`/`clearActiveProject`, siguiendo el patrón existente con entityStore, dockerStore y connectionStore.
3. **Estado local para grupos colapsados**: Se usa `useState` con un `Set<string>` en `RouteList.jsx` en lugar de estado global, ya que el estado de colapso es efímero y local al componente.
4. **Generación de body template como función pura**: La lógica de generación de template se implementa como función pura `generateBodyTemplate(fields)` para facilitar testing.
5. **Secciones informativas colapsables**: Se usa estado local `useState` para controlar la visibilidad de paneles de explicación, sin persistencia.

## Componentes e Interfaces

### Req 1: Corrección del crash — FrontendGenerator + frontendCode.js

**Cambios en `FrontendGenerator.jsx`**:
- En el `useEffect` que mapea entidades del proyecto, filtrar entidades con `entityName === 'Auth'`.
- Asegurar que el mapeo `{ name: e.entityName, fields: e.fields, fieldCount: e.fields?.length || 0 }` produce objetos con `name` definido.

**Cambios en `frontendCode.js`**:
- Agregar guard en `toPlural()`:
```javascript
function toPlural(name) {
  if (!name) {
    throw new Error('toPlural: el nombre de entidad no puede ser undefined o vacío');
  }
  // ... lógica existente
}
```

**Flujo de datos corregido**:
```
Proyecto.entities [{entityName: "User", fields: [...]}]
  → filtrar Auth
  → mapear a [{name: "User", fields: [...], fieldCount: N}]
  → frontendStore.entities
  → generate() → [{entityName: "User", fields: [...]}]
  → generateFrontendProject() → toPlural("User") ✓
```

### Req 2: Menú Contextual de Proyecto — Sidebar.jsx

**Nuevo sub-componente `ProjectContextMenu`** (inline en Sidebar.jsx):
- Dropdown/popover que se muestra al hacer clic en la sección de proyecto activo.
- Con proyecto activo: muestra nombre, opciones "Guardar", "Cambiar", "Crear nuevo".
- Sin proyecto activo: muestra "Sin proyecto activo", opciones "Abrir proyecto", "Crear nuevo".
- "Cambiar proyecto" muestra lista inline de proyectos existentes.
- "Crear nuevo" navega a `/projects`.

**Interfaz**:
```javascript
// Estado local en Sidebar
const [menuOpen, setMenuOpen] = useState(false)
const [showProjectList, setShowProjectList] = useState(false)

// Acciones del projectStore utilizadas
const { projects, setActiveProject, loadProjects, saveCurrentProject } = useProjectStore()
```

### Req 3: Grupos Colapsables — RouteList.jsx

**Cambios en `RouteList.jsx`**:
```javascript
const [collapsedGroups, setCollapsedGroups] = useState(new Set())

const toggleGroup = (resource) => {
  setCollapsedGroups(prev => {
    const next = new Set(prev)
    if (next.has(resource)) next.delete(resource)
    else next.add(resource)
    return next
  })
}
```

- El grupo que contiene el `selectedRoute` nunca se colapsa (se fuerza expandido).
- Indicador visual: `▶` colapsado, `▼` expandido + badge con conteo de endpoints.

### Req 4: Limpieza de apiStore — projectStore.js

**Cambios en `projectStore.js`**:
```javascript
import useApiStore from './apiStore';

// En setActiveProject y clearActiveProject:
useApiStore.setState({
  routes: [],
  selectedRoute: null,
  request: { params: {}, query: {}, headers: {}, body: '' },
  response: { status: null, headers: {}, body: null, time: null },
});
```

### Req 5: Plantilla de Body — RequestBuilder.jsx + apiStore.js

**Nueva función pura `generateBodyTemplate(fields)`**:
```javascript
const AUTO_FIELDS = new Set(['_id', 'createdAt', 'updatedAt', '__v'])

const PLACEHOLDER_MAP = {
  String: '""',
  Number: '0',
  Boolean: 'false',
  Date: '"2024-01-01T00:00:00.000Z"',
  ObjectId: '"<id>"',
}

function generateBodyTemplate(fields) {
  if (!fields || fields.length === 0) return null
  const filtered = fields.filter(f => !AUTO_FIELDS.has(f.name))
  if (filtered.length === 0) return null
  const obj = {}
  for (const field of filtered) {
    obj[field.name] = PLACEHOLDER_MAP[field.type] !== undefined
      ? JSON.parse(PLACEHOLDER_MAP[field.type])
      : ''
  }
  return JSON.stringify(obj, null, 2)
}
```

**Cambios en `RequestBuilder.jsx`**:
- Recibir prop `entitySchemas` (array de esquemas de entidad).
- Cuando `showBody` es true, buscar el esquema de la entidad asociada al recurso del endpoint.
- Mostrar botón "Generar template" junto al textarea.
- Al hacer clic o al seleccionar un endpoint POST/PUT/PATCH, auto-rellenar el body con el template.

**Cambios en `APIExplorer.jsx`**:
- Pasar `entitySchemas` al `RequestBuilder` (obtenidos del backend o del proyecto activo).

### Req 6: Explicaciones en ConnectionManager — ConnectionManager.jsx

**Nuevo componente inline `InfoPanel`**:
- Sección colapsable al inicio de la página.
- Contenido: propósito del Gestor de Conexiones, diferencia con Frontend Generator, flujo de 3 pasos.
- Estado: `const [infoCollapsed, setInfoCollapsed] = useState(false)`.
- Se muestra prominente cuando no hay código generado; colapsable después de generar.

### Req 7: Onboarding en Dashboard — Dashboard.jsx

**Cambios en `Dashboard.jsx`**:
- Sección de bienvenida condicional (visible para nuevos usuarios o sin proyecto activo).
- Tooltips/descripciones en cada stat card (usando atributo `title` o texto descriptivo debajo).
- Banner "Crear o abrir proyecto" cuando `!activeProject`.
- Descripciones de una línea debajo de cada Quick Action.
- Sección de proyecto activo cuando hay uno seleccionado.

**Integración con stores**:
```javascript
import useProjectStore from '../stores/projectStore'
const activeProject = useProjectStore((s) => s.getActiveProject())
```

### Req 8: Clarificación flujo Frontend↔Conexión

**Cambios en `FrontendGenerator.jsx`**:
- Nota informativa: "Generar un frontend NO crea una conexión automáticamente".
- Enlace: "¿Solo necesitas código de conexión API? → Gestor de Conexiones".
- Mensaje post-generación con próximos pasos.

**Cambios en `ConnectionManager.jsx`**:
- Enlace: "¿Necesitas un proyecto frontend completo? → Generador de Frontend".
- Mensaje post-generación con próximos pasos de integración.

### Req 9: Visibilidad de nombre en EntitySelector

**Cambios en `EntitySelector.jsx`**:
- Aplicar fallback: `entity.name || 'Sin nombre'` en el render de la tarjeta.
- El CSS ya muestra `.entity-card-name` — solo asegurar que el valor nunca sea vacío.

## Modelos de Datos

### Entidad_Proyecto (existente, sin cambios)
```typescript
interface EntidadProyecto {
  entityName: string
  fields: Array<{
    name: string
    type: 'String' | 'Number' | 'Boolean' | 'Date' | 'ObjectId'
    required: boolean
    validations: Record<string, any>
  }>
}
```

### Entidad_Store (existente, sin cambios)
```typescript
interface EntidadStore {
  name: string
  fields: Array<Field>
  fieldCount: number
}
```

### apiStore initial state (referencia para reset)
```typescript
interface ApiStoreReset {
  routes: []
  selectedRoute: null
  request: { params: {}, query: {}, headers: {}, body: '' }
  response: { status: null, headers: {}, body: null, time: null }
}
```

### Body Template Placeholder Map
```typescript
const PLACEHOLDER_MAP: Record<string, any> = {
  String: "",
  Number: 0,
  Boolean: false,
  Date: "2024-01-01T00:00:00.000Z",
  ObjectId: "<id>"
}
```

### Campos auto-generados excluidos
```typescript
const AUTO_FIELDS = ['_id', 'createdAt', 'updatedAt', '__v']
```

## Correctness Properties

*Una propiedad es una característica o comportamiento que debe mantenerse verdadero en todas las ejecuciones válidas de un sistema — esencialmente, una declaración formal sobre lo que el sistema debe hacer. Las propiedades sirven como puente entre especificaciones legibles por humanos y garantías de corrección verificables por máquina.*

### Property 1: Round-trip del mapeo de entidades

*Para cualquier* array de Entidad_Proyecto con campos `entityName` y `fields` válidos, mapear a Entidad_Store (entityName → name) y luego reconstruir entitySchemas (name → entityName) debe producir un array equivalente al original (mismos entityName y fields para cada entidad).

**Validates: Requirements 1.1, 1.2**

### Property 2: Exclusión de Auth en el filtrado de entidades

*Para cualquier* array de Entidad_Proyecto que contenga una entidad con `entityName === 'Auth'`, después de aplicar el filtro de exclusión, el array resultante no debe contener ninguna entidad con nombre "Auth", y todas las demás entidades deben preservarse intactas.

**Validates: Requirements 1.4**

### Property 3: Reset de apiStore al cambiar/limpiar proyecto

*Para cualquier* estado previo del apiStore (con routes, selectedRoute, request y response arbitrarios), al ejecutar `setActiveProject(id)` o `clearActiveProject()`, el apiStore debe quedar con `routes: []`, `selectedRoute: null`, `request` y `response` en sus valores iniciales.

**Validates: Requirements 4.1, 4.2**

### Property 4: Generación correcta de body template

*Para cualquier* esquema de entidad con campos de tipos válidos (String, Number, Boolean, Date, ObjectId), la función `generateBodyTemplate(fields)` debe producir un JSON que: (a) contenga todos los campos del esquema excepto los auto-generados (_id, createdAt, updatedAt, __v), (b) asigne a cada campo un valor placeholder correspondiente a su tipo, y (c) sea JSON válido parseable.

**Validates: Requirements 5.1, 5.2, 5.5**

### Property 5: Fallback "Sin nombre" para entidades sin nombre

*Para cualquier* entidad cuyo campo `name` sea `undefined`, `null` o string vacío, el valor de display debe ser "Sin nombre" en lugar de un espacio vacío o undefined.

**Validates: Requirements 9.4**

## Manejo de Errores

| Escenario | Comportamiento |
|---|---|
| `toPlural()` recibe `undefined` o `''` | Lanza `Error` descriptivo en lugar de crash silencioso |
| Backend no responde al recargar rutas post-cambio de proyecto | `apiStore.routes` se establece como `[]`, RouteList muestra estado vacío |
| Endpoint sin esquema de entidad asociado | RequestBuilder muestra placeholder genérico `{ "key": "value" }` |
| `generateBodyTemplate` recibe `fields` vacío o `null` | Retorna `null`, no se auto-rellena el body |
| Proyecto sin entidades | EntitySelector muestra mensaje "No entities available" |
| `entity.name` es `undefined` o vacío | EntitySelector muestra "Sin nombre" como fallback |
| Error al guardar proyecto desde menú contextual | Se muestra mensaje de error en el menú |

## Estrategia de Testing

### Testing basado en propiedades (PBT)

Se utilizará **fast-check** como librería de PBT para JavaScript/React.

Cada propiedad del documento se implementará como un test con mínimo 100 iteraciones:

1. **Property 1 (Round-trip mapeo)**: Generar arrays aleatorios de `{entityName, fields}`, aplicar mapeo ida y vuelta, verificar equivalencia.
   - Tag: `Feature: admin-ux-improvements, Property 1: Round-trip del mapeo de entidades`

2. **Property 2 (Exclusión Auth)**: Generar arrays aleatorios de entidades (algunos con Auth), aplicar filtro, verificar ausencia de Auth y preservación del resto.
   - Tag: `Feature: admin-ux-improvements, Property 2: Exclusión de Auth en el filtrado de entidades`

3. **Property 3 (Reset apiStore)**: Generar estados aleatorios de apiStore, ejecutar setActiveProject/clearActiveProject, verificar reset.
   - Tag: `Feature: admin-ux-improvements, Property 3: Reset de apiStore al cambiar/limpiar proyecto`

4. **Property 4 (Body template)**: Generar esquemas aleatorios con campos de tipos variados (incluyendo auto-generados), verificar template correcto.
   - Tag: `Feature: admin-ux-improvements, Property 4: Generación correcta de body template`

5. **Property 5 (Fallback nombre)**: Generar entidades con nombres aleatorios (incluyendo undefined, null, vacío), verificar fallback.
   - Tag: `Feature: admin-ux-improvements, Property 5: Fallback "Sin nombre" para entidades sin nombre`

### Tests unitarios (example-based)

Tests de ejemplo para criterios no cubiertos por PBT:
- **UI rendering**: Verificar presencia de elementos (menú contextual, secciones informativas, tooltips, enlaces cruzados).
- **Interacciones**: Toggle de grupos colapsables, navegación desde menú contextual.
- **Edge cases**: `toPlural(undefined)` lanza error, endpoint sin esquema muestra placeholder genérico.
- **Integración**: API Explorer recarga rutas al montar con proyecto activo.

### Configuración de tests

- Framework: Vitest + React Testing Library
- PBT: fast-check (mínimo 100 iteraciones por propiedad)
- Las funciones puras (`generateBodyTemplate`, mapeo de entidades, filtro Auth) se testean directamente sin necesidad de renderizar componentes.
- Los tests de stores (apiStore reset) se testean usando Zustand directamente.
