# Plan de Implementación: Mejoras UX del Panel de Administración

## Visión General

Implementación incremental de 9 mejoras UX: corrección de crash en FrontendGenerator, menú contextual de proyecto, grupos colapsables, limpieza de apiStore, plantilla de body, explicaciones en ConnectionManager, onboarding en Dashboard, clarificación de flujo Frontend↔Conexión, y fallback de nombre en EntitySelector. Se priorizan los bugfixes y cambios de stores primero, luego componentes UI, y finalmente tests.

## Tareas

- [x] 1. Corregir crash del Generador de Frontend y guard de toPlural
  - [x] 1.1 Agregar guard en `toPlural()` en `admin-panel/src/generators/frontendCode.js`
    - Agregar validación al inicio de `toPlural(name)`: si `name` es `undefined`, `null` o string vacío, lanzar `Error('toPlural: el nombre de entidad no puede ser undefined o vacío')`
    - Aplicar el mismo guard defensivo en `toCamelCase()` y `toKebabCase()`
    - _Requisitos: 1.3, 1.6_

  - [x] 1.2 Filtrar entidad "Auth" y corregir mapeo en `admin-panel/src/pages/FrontendGenerator.jsx`
    - En el `useEffect` que mapea `activeProject.entities`, agregar `.filter(e => e.entityName !== 'Auth')` antes del `.map()`
    - Asegurar que el mapeo produce `{ name: e.entityName, fields: e.fields || [], fieldCount: e.fields?.length || 0 }` con `name` siempre definido
    - _Requisitos: 1.1, 1.2, 1.4_

  - [ ]* 1.3 Escribir test de propiedad para round-trip del mapeo de entidades
    - **Property 1: Round-trip del mapeo de entidades**
    - Generar arrays aleatorios de `{ entityName, fields }` con fast-check, aplicar mapeo ida (entityName→name) y vuelta (name→entityName), verificar equivalencia
    - Crear archivo `admin-panel/src/__tests__/generators/frontendGenerator.property.test.js`
    - **Valida: Requisitos 1.1, 1.2**

  - [ ]* 1.4 Escribir test de propiedad para exclusión de Auth
    - **Property 2: Exclusión de Auth en el filtrado de entidades**
    - Generar arrays aleatorios de entidades (algunos con entityName === 'Auth'), aplicar filtro, verificar ausencia de Auth y preservación del resto
    - Agregar al archivo `admin-panel/src/__tests__/generators/frontendGenerator.property.test.js`
    - **Valida: Requisitos 1.4**

- [x] 2. Checkpoint — Verificar que los tests pasan
  - Ejecutar tests existentes y nuevos, asegurar que no hay regresiones. Preguntar al usuario si surgen dudas.

- [x] 3. Implementar limpieza de apiStore al cambiar de proyecto
  - [x] 3.1 Agregar reset de apiStore en `admin-panel/src/stores/projectStore.js`
    - Importar `useApiStore` de `'./apiStore'`
    - En `setActiveProject()`, después de la línea `set({ activeProjectId: id })`, agregar `useApiStore.setState({ routes: [], selectedRoute: null, request: { params: {}, query: {}, headers: {}, body: '' }, response: { status: null, headers: {}, body: null, time: null } })`
    - En `clearActiveProject()`, agregar el mismo reset de apiStore
    - _Requisitos: 4.1, 4.2_

  - [ ]* 3.2 Escribir test de propiedad para reset de apiStore
    - **Property 3: Reset de apiStore al cambiar/limpiar proyecto**
    - Generar estados aleatorios de apiStore con fast-check, ejecutar reset, verificar que queda en estado inicial
    - Crear archivo `admin-panel/src/__tests__/stores/projectStore.property.test.js`
    - **Valida: Requisitos 4.1, 4.2**

- [x] 4. Implementar menú contextual de proyecto en Sidebar
  - [x] 4.1 Crear sub-componente `ProjectContextMenu` en `admin-panel/src/components/Sidebar.jsx`
    - Agregar estado local `menuOpen` y `showProjectList` con `useState`
    - Importar `useNavigate` de react-router-dom y `useProjectStore`
    - Con proyecto activo: mostrar nombre, opciones "Guardar", "Cambiar proyecto" (muestra lista inline), "Crear nuevo" (navega a `/projects`)
    - Sin proyecto activo: mostrar "Sin proyecto activo", opciones "Abrir proyecto" (muestra lista), "Crear nuevo"
    - Reemplazar el bloque `sidebar-active-project` existente con el nuevo menú contextual
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 4.2 Agregar estilos del menú contextual en `admin-panel/src/components/Sidebar.css`
    - Estilos para `.project-context-menu`, `.project-menu-dropdown`, `.project-menu-item`, `.project-list-inline`
    - Posicionamiento del dropdown, hover states, transiciones
    - _Requisitos: 2.1_

- [x] 5. Implementar grupos colapsables en RouteList
  - [x] 5.1 Agregar lógica de colapso en `admin-panel/src/components/RouteList.jsx`
    - Importar `useState` (ya importa `useMemo`)
    - Agregar estado `collapsedGroups` como `new Set()`
    - Función `toggleGroup(resource)` que alterna la presencia del recurso en el Set
    - En el render de cada grupo: hacer clic en el título llama a `toggleGroup`
    - Si el grupo está colapsado, no renderizar los endpoints hijos (excepto si contiene el `selectedRoute`)
    - Mostrar indicador `▶`/`▼` y badge con conteo de endpoints junto al título del grupo
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [x] 5.2 Agregar estilos de colapso en `admin-panel/src/components/RouteList.css`
    - Estilos para `.route-group-toggle`, `.route-group-badge`, cursor pointer en título, transición del icono
    - _Requisitos: 3.4_

- [x] 6. Implementar plantilla de body auto-generada en RequestBuilder
  - [x] 6.1 Crear función `generateBodyTemplate` y actualizar `admin-panel/src/components/RequestBuilder.jsx`
    - Definir constantes `AUTO_FIELDS` y `PLACEHOLDER_MAP` dentro del archivo
    - Implementar función pura `generateBodyTemplate(fields)` que filtra campos auto-generados y genera JSON con placeholders por tipo
    - Agregar prop `entitySchemas` al componente
    - Cuando `showBody` es true, buscar el esquema de la entidad asociada al recurso del endpoint (`route.resource`)
    - Mostrar botón "Generar template" junto al textarea del body
    - Al hacer clic en el botón, generar template y actualizar el body via `onUpdateRequest('body', template)`
    - Si no hay esquema asociado, mantener placeholder genérico `{ "key": "value" }`
    - _Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 6.2 Pasar `entitySchemas` desde `admin-panel/src/pages/APIExplorer.jsx` al RequestBuilder
    - Obtener entidades del proyecto activo via `useProjectStore` o del `entityStore`
    - Pasar como prop `entitySchemas` al componente `RequestBuilder`
    - _Requisitos: 5.1_

  - [ ]* 6.3 Escribir test de propiedad para generación de body template
    - **Property 4: Generación correcta de body template**
    - Generar esquemas aleatorios con campos de tipos variados (incluyendo auto-generados) con fast-check
    - Verificar que el template: (a) excluye campos auto-generados, (b) asigna placeholders correctos por tipo, (c) es JSON válido parseable
    - Crear archivo `admin-panel/src/__tests__/components/requestBuilder.property.test.js`
    - **Valida: Requisitos 5.1, 5.2, 5.5**

- [x] 7. Checkpoint — Verificar que los tests pasan
  - Ejecutar todos los tests, asegurar que no hay regresiones. Preguntar al usuario si surgen dudas.

- [x] 8. Agregar explicaciones y guía en ConnectionManager
  - [x] 8.1 Agregar sección informativa colapsable en `admin-panel/src/pages/ConnectionManager.jsx`
    - Agregar estado local `infoCollapsed` con `useState(false)`
    - Insertar sección al inicio de la página (después del `<h1>`) con: propósito del Gestor de Conexiones, diferencia con Frontend Generator, flujo de 3 pasos
    - Mostrar prominente cuando no hay código generado; colapsable después de generar
    - Agregar enlace cruzado: "¿Necesitas un proyecto frontend completo? → Generador de Frontend" con `<Link to="/frontend">`
    - Agregar mensaje post-generación con próximos pasos de integración
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5, 8.3, 8.5_

- [x] 9. Agregar onboarding y guías en Dashboard
  - [x] 9.1 Agregar sección de bienvenida y proyecto activo en `admin-panel/src/pages/Dashboard.jsx`
    - Importar `useProjectStore` y obtener `getActiveProject()`
    - Agregar sección de bienvenida condicional (visible cuando no hay proyecto activo) con propósito del panel y pasos recomendados
    - Agregar banner "Crear o abrir proyecto" cuando `!activeProject`
    - Agregar sección de proyecto activo cuando hay uno seleccionado (nombre, número de entidades)
    - Agregar tooltips/descripciones en cada stat card (atributo `title` o texto descriptivo)
    - Agregar descripciones de una línea debajo de cada Quick Action
    - _Requisitos: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 10. Agregar clarificación del flujo Frontend↔Conexión en FrontendGenerator
  - [x] 10.1 Agregar notas informativas y enlaces cruzados en `admin-panel/src/pages/FrontendGenerator.jsx`
    - Agregar nota informativa: "Generar un frontend NO crea una conexión automáticamente"
    - Agregar enlace: "¿Solo necesitas código de conexión API? → Gestor de Conexiones" con `<Link to="/connections">`
    - Agregar mensaje post-generación con próximos pasos recomendados
    - _Requisitos: 8.1, 8.2, 8.4_

- [x] 11. Corregir visibilidad de nombre en EntitySelector
  - [x] 11.1 Agregar fallback "Sin nombre" en `admin-panel/src/components/EntitySelector.jsx`
    - En el render de `.entity-card-name`, cambiar `{entity.name}` por `{entity.name || 'Sin nombre'}`
    - Actualizar el `aria-label` del checkbox para usar el mismo fallback
    - _Requisitos: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [ ]* 11.2 Escribir test de propiedad para fallback "Sin nombre"
    - **Property 5: Fallback "Sin nombre" para entidades sin nombre**
    - Generar entidades con nombres aleatorios (incluyendo undefined, null, vacío) con fast-check
    - Verificar que el valor de display es "Sin nombre" cuando el nombre es falsy, y el nombre original cuando es truthy
    - Crear archivo `admin-panel/src/__tests__/components/entitySelector.property.test.js`
    - **Valida: Requisitos 9.4**

- [x] 12. Checkpoint final — Verificar que todos los tests pasan
  - Ejecutar toda la suite de tests, asegurar que no hay regresiones. Preguntar al usuario si surgen dudas.

## Notas

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido
- Cada tarea referencia requisitos específicos para trazabilidad
- Los checkpoints aseguran validación incremental
- Los property tests validan propiedades universales de corrección con fast-check
- Los unit tests validan ejemplos específicos y edge cases
- Framework de testing: Vitest + fast-check
