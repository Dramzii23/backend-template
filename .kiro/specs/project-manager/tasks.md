# Plan de Implementación: Project Manager

## Visión General

Implementación incremental del módulo Project Manager para el panel de administración. Se comienza con el store y utilidades de serialización, luego la página UI con sus vistas, seguido de la integración con Sidebar/App.jsx, y finalmente la sincronización con los stores existentes y la funcionalidad de exportación.

## Tareas

- [x] 1. Crear utilidades de serialización y funciones auxiliares del proyecto
  - [x] 1.1 Crear `admin-panel/src/utils/projectSerializer.js` con las funciones puras: `serializeProject`, `deserializeProject`, `applyDefaults`, `toKebabCase`
    - `applyDefaults` debe asignar valores por defecto para campos faltantes: `id` → `proj_{timestamp}`, `name` → `'Sin nombre'`, `createdAt` → ISO timestamp actual, `entities` → `[]`, `dockerConfig` → `null`, `connectionConfig` → `null`
    - `toKebabCase` debe transformar nombres a minúsculas, reemplazar espacios y caracteres especiales por guiones, sin guiones consecutivos ni al inicio/final
    - Definir y exportar la constante `BASE_ENTITIES` con las entidades User y Auth según el diseño
    - _Requisitos: 11.1, 11.2, 11.3, 11.4, 1.1_

  - [ ]* 1.2 Escribir test de propiedad para round-trip de serialización
    - **Propiedad 3: Round-trip de serialización en localStorage**
    - **Valida: Requisitos 2.1, 2.2, 2.4, 11.1, 11.2, 11.3**

  - [ ]* 1.3 Escribir test de propiedad para resiliencia de deserialización
    - **Propiedad 4: Resiliencia de deserialización**
    - **Valida: Requisitos 2.3, 11.4**

  - [ ]* 1.4 Escribir test de propiedad para transformación kebab-case
    - **Propiedad 9: Transformación de nombre a kebab-case para exportación**
    - **Valida: Requisito 6.3**

- [x] 2. Implementar `projectStore` con CRUD y persistencia en localStorage
  - [x] 2.1 Crear `admin-panel/src/stores/projectStore.js` con el store de Zustand
    - Estado: `projects` (array), `activeProjectId` (string|null)
    - Acción `loadProjects`: leer de localStorage clave `admin_projects`, deserializar con `applyDefaults`, manejar datos corruptos retornando array vacío
    - Acción `createProject(name)`: validar nombre no vacío/solo espacios, generar ID `proj_{timestamp}`, incluir `BASE_ENTITIES`, persistir inmediatamente, establecer como proyecto activo
    - Acción `deleteProject(id)`: eliminar de la lista, persistir, si era activo limpiar `activeProjectId`
    - Acción `updateProject(id, updates)`: actualizar proyecto, persistir inmediatamente
    - Getter `getActiveProject()`: retornar proyecto activo o null
    - Persistencia con `saveToStorage` siguiendo el patrón de `appsStore.js`
    - _Requisitos: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.3, 7.2, 7.3_

  - [ ]* 2.2 Escribir test de propiedad para invariante de creación de proyecto
    - **Propiedad 1: Invariante de creación de proyecto**
    - **Valida: Requisitos 1.1, 1.3, 1.4**

  - [ ]* 2.3 Escribir test de propiedad para rechazo de nombres inválidos
    - **Propiedad 2: Rechazo de nombres inválidos**
    - **Valida: Requisito 1.2**

  - [ ]* 2.4 Escribir test de propiedad para ordenamiento por fecha
    - **Propiedad 5: Ordenamiento de proyectos por fecha**
    - **Valida: Requisito 3.3**

- [x] 3. Implementar gestión de entidades y sincronización de stores
  - [x] 3.1 Añadir acciones de entidades al `projectStore`: `addEntityToProject(entitySchema)`, `removeEntityFromProject(entityName)`
    - Añadir entidad al proyecto activo y persistir
    - Eliminar entidad del proyecto activo y persistir
    - _Requisitos: 5.1, 5.2_

  - [x] 3.2 Implementar funciones de sincronización en `projectStore`: `setActiveProject(id)`, `clearActiveProject()`, `captureCurrentState()`, `syncProjectToStores(project)`
    - `captureCurrentState`: leer estado actual de `entityStore`, `dockerStore`, `connectionStore` y retornar snapshot
    - `syncProjectToStores`: cargar entidades, dockerConfig y connectionConfig del proyecto en los stores correspondientes
    - `setActiveProject`: guardar estado del proyecto activo anterior (captureCurrentState), luego sincronizar el nuevo proyecto (syncProjectToStores)
    - `clearActiveProject`: limpiar `activeProjectId` y resetear stores relacionados
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5, 7.3_

  - [ ]* 3.3 Escribir test de propiedad para sincronización de stores al activar proyecto
    - **Propiedad 6: Sincronización de stores al activar proyecto**
    - **Valida: Requisitos 4.2, 4.3, 4.4**

  - [ ]* 3.4 Escribir test de propiedad para captura de estado al cambiar de proyecto
    - **Propiedad 7: Captura de estado al cambiar de proyecto**
    - **Valida: Requisito 4.5**

  - [ ]* 3.5 Escribir test de propiedad para invariante de gestión de entidades
    - **Propiedad 8: Invariante de gestión de entidades**
    - **Valida: Requisitos 5.1, 5.2**

- [x] 4. Checkpoint — Verificar store y utilidades
  - Asegurar que todos los tests pasan, preguntar al usuario si surgen dudas.

- [x] 5. Crear la página `ProjectManager` con vistas de lista, creación y detalle
  - [x] 5.1 Crear `admin-panel/src/pages/ProjectManager.css` con los estilos de la página
    - Estilos para la vista de lista (tarjetas de proyecto, indicador de activo, estado vacío)
    - Estilos para el formulario de creación (campo de nombre, botones)
    - Estilos para la vista de detalle (lista de entidades, botones de acción, diálogo de confirmación)
    - Seguir los patrones de estilo existentes en `AppsManager.css` y `Pages.css`
    - _Requisitos: 3.1, 3.2, 4.6, 6.2, 7.1_

  - [x] 5.2 Crear `admin-panel/src/pages/ProjectManager.jsx` con las tres vistas internas
    - Vista Lista: mostrar proyectos con nombre, fecha de creación, cantidad de entidades; ordenados por fecha descendente; indicador visual del proyecto activo; estado vacío con mensaje y botón de crear
    - Vista Creación: formulario con campo de nombre, validación de nombre no vacío/solo espacios, mensaje de error inline, botones crear/cancelar
    - Vista Detalle: mostrar entidades del proyecto activo, botones de exportar ZIP/JSON, botón de eliminar con diálogo de confirmación, advertencia si proyecto tiene solo entidades base al exportar
    - Gestionar vistas con estado local (`view`: 'list' | 'create' | 'detail')
    - _Requisitos: 1.1, 1.2, 3.1, 3.2, 3.3, 4.1, 4.6, 5.3, 6.2, 7.1, 7.4_

  - [ ]* 5.3 Escribir tests unitarios para el componente `ProjectManager`
    - Test de renderizado de lista vacía con mensaje y botón de crear
    - Test de indicador visual de proyecto activo
    - Test de diálogo de confirmación de eliminación
    - Test de validación de nombre vacío en formulario de creación
    - _Requisitos: 1.2, 3.2, 4.6, 7.1, 7.4_

- [x] 6. Integrar con Sidebar y App.jsx
  - [x] 6.1 Modificar `admin-panel/src/components/Sidebar.jsx`
    - Añadir entrada `{ path: '/projects', label: 'Proyectos', icon: '📁' }` al array `menuItems`
    - Importar `useProjectStore` y leer `activeProjectId` y `getActiveProject`
    - Mostrar el nombre del proyecto activo debajo de la navegación cuando existe un proyecto activo
    - _Requisitos: 8.1, 8.3_

  - [x] 6.2 Modificar `admin-panel/src/App.jsx`
    - Importar `ProjectManager` desde `./pages/ProjectManager`
    - Añadir `<Route path="/projects" element={<ProjectManager />} />` al bloque de rutas
    - _Requisito: 8.2_

- [x] 7. Implementar funcionalidad de exportación ZIP y JSON
  - [x] 7.1 Añadir acciones de exportación al `projectStore`: `exportProjectAsZip(id)`, `exportProjectAsJson(id)`, `importProjectFromJson(jsonData)`
    - `exportProjectAsZip`: generar archivos de entidades y configuración Docker, crear ZIP con `createZip` de `zipExport.js`, descargar con nombre en kebab-case
    - `exportProjectAsJson`: serializar proyecto a JSON, crear Blob y descargar con nombre en kebab-case
    - `importProjectFromJson`: validar que tenga campo `name`, parsear JSON (manejar errores), crear proyecto con ID nuevo, persistir
    - Manejar errores de generación ZIP mostrando mensaje descriptivo
    - _Requisitos: 6.1, 6.3, 6.4, 10.1, 10.2, 10.3, 10.4_

  - [ ]* 7.2 Escribir test de propiedad para round-trip de exportación/importación JSON
    - **Propiedad 10: Round-trip de exportación/importación JSON**
    - **Valida: Requisitos 10.1, 10.2**

  - [ ]* 7.3 Escribir tests unitarios para exportación
    - Test de advertencia al exportar proyecto con solo entidades base
    - Test de error en generación de ZIP
    - Test de importación de JSON inválido (no parseable)
    - Test de importación de JSON sin campo `name`
    - _Requisitos: 6.2, 6.4, 10.3, 10.4_

- [x] 8. Checkpoint — Verificar UI y exportación
  - Asegurar que todos los tests pasan, preguntar al usuario si surgen dudas.

- [x] 9. Integrar módulos existentes con el contexto de proyecto
  - [x] 9.1 Modificar `admin-panel/src/pages/EntityGenerator.jsx` para notificar al `projectStore` cuando se genera una entidad con proyecto activo
    - Importar `useProjectStore`, leer `activeProjectId`
    - Tras generación exitosa, si hay proyecto activo, llamar `addEntityToProject` con el esquema generado
    - _Requisitos: 5.1, 5.4_

  - [x] 9.2 Modificar `admin-panel/src/pages/DockerExporter.jsx` para usar entidades del proyecto activo como contexto
    - Importar `useProjectStore`, leer proyecto activo
    - Si hay proyecto activo, pasar entidades del proyecto al generador Docker en lugar de usar valores por defecto
    - Si no hay proyecto activo, mantener comportamiento actual sin cambios
    - _Requisitos: 9.1, 9.3_

  - [x] 9.3 Modificar `admin-panel/src/pages/FrontendGenerator.jsx` para usar entidades del proyecto activo
    - Importar `useProjectStore`, leer proyecto activo
    - Si hay proyecto activo, usar entidades del proyecto como fuente de datos en lugar de consultar la API del backend
    - Si no hay proyecto activo, mantener comportamiento actual (consultar API)
    - _Requisitos: 9.2, 9.3_

  - [ ]* 9.4 Escribir tests de integración para sincronización entre stores
    - Test de sincronización projectStore → entityStore/dockerStore/connectionStore
    - Test de modo independiente sin proyecto activo (EntityGenerator, DockerExporter, FrontendGenerator operan sin cambios)
    - _Requisitos: 4.2, 4.3, 4.4, 5.4, 9.1, 9.2, 9.3_

- [x] 10. Checkpoint final — Verificar integración completa
  - Asegurar que todos los tests pasan, preguntar al usuario si surgen dudas.

## Notas

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido
- Cada tarea referencia requisitos específicos para trazabilidad
- Los checkpoints aseguran validación incremental
- Los tests de propiedades validan propiedades universales de correctitud usando fast-check
- Los tests unitarios validan ejemplos específicos y edge cases
- Se utiliza vitest como test runner y fast-check para property-based testing
