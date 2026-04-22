# Plan de Implementación

- [x] 1. Escribir test de exploración de la condición del bug
  - **Property 1: Bug Condition** - Campos de Entidades Vacíos y Rutas Sin Auth
  - **CRITICAL**: Este test DEBE FALLAR en el código sin corregir — el fallo confirma que el bug existe
  - **NO intentes corregir el test ni el código cuando falle**
  - **NOTA**: Este test codifica el comportamiento esperado — validará el fix cuando pase después de la implementación
  - **GOAL**: Generar contraejemplos que demuestren que el bug existe
  - **Enfoque PBT con Alcance Definido**: Acotar la propiedad a los casos concretos de fallo para asegurar reproducibilidad
  - **Sub-bug 1 (campos vacíos)**: Usar `fast-check` para generar arrays de entidades con campos variados. Llamar a `generateApp(entities)` y verificar que el código generado NO contiene verificación de token en las rutas de entidades (confirma bug de auth). Llamar a la lógica de `getEntities()` mockeando `fs.readdirSync` y verificar que retorna solo strings sin campos (confirma bug de campos vacíos)
  - **Sub-bug 2 (rutas sin auth)**: Para cualquier conjunto de entidades, verificar que `generateApp(entities)` genera rutas de entidades SIN el patrón `token ? <Component /> : <Navigate to="/login" />`
  - Archivo de test: `admin-panel/src/__tests__/generators/frontendCode.bugCondition.test.js` (para rutas sin auth) y `src/__tests__/controllers/AdminController.bugCondition.test.js` (para campos vacíos)
  - Ejecutar tests en código SIN CORREGIR
  - **RESULTADO ESPERADO**: Tests FALLAN (esto es correcto — demuestra que el bug existe)
  - Documentar los contraejemplos encontrados para entender la causa raíz
  - Marcar tarea como completa cuando los tests estén escritos, ejecutados, y el fallo documentado
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 2. Escribir tests de preservación con property-based testing (ANTES de implementar el fix)
  - **Property 2: Preservation** - Archivos Base, Componentes y Dashboard Sin Cambios
  - **IMPORTANTE**: Seguir la metodología de observación primero
  - **Observar**: Ejecutar `generateFrontendProject()` en código SIN CORREGIR con entidades de ejemplo y capturar la salida de archivos base (package.json, vite.config.js, main.jsx, App.css, Login, Register, Navbar, Sidebar, DataTable, FormField, Layout, api service)
  - **Observar**: Verificar que `generateApp()` genera la ruta del Dashboard con verificación de token: `token ? <Dashboard /> : <Navigate to="/login" />`
  - **Observar**: Verificar que `generateDashboard()`, `generateSidebar()`, `generateNavbar()` producen salida consistente
  - Escribir property-based tests con `fast-check`: para cualquier conjunto de entidades generado aleatoriamente, los archivos base del proyecto generado deben ser idénticos (no dependen de las entidades excepto Dashboard, Sidebar y App)
  - Escribir test de preservación: para cualquier conjunto de entidades, el Dashboard en App.jsx generado debe tener verificación de token
  - Archivo de test: `admin-panel/src/__tests__/generators/frontendCode.preservation.test.js`
  - Ejecutar tests en código SIN CORREGIR
  - **RESULTADO ESPERADO**: Tests PASAN (esto confirma el comportamiento base a preservar)
  - Marcar tarea como completa cuando los tests estén escritos, ejecutados, y pasando en código sin corregir
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7_

- [x] 3. Fix para campos de entidades vacíos, rutas sin auth, y almacenamiento de campos

  - [x] 3.1 Modificar `getEntities()` en `AdminController.js` para parsear esquemas Mongoose
    - Hacer `require()` de cada modelo desde `src/models/` y acceder a `Model.schema.paths`
    - Para cada path del esquema (excluyendo `_id`, `__v`, `createdAt`, `updatedAt`), extraer: `name`, `type` (String, Number, Boolean, Date, ObjectId), `required`, `validations` (enum, minlength, maxlength, min, max, match, ref)
    - Retornar la respuesta como array de objetos `{ name, fields }` en lugar de array de strings
    - Mantener compatibilidad: la respuesta sigue incluyendo nombres de entidades correctamente
    - _Bug_Condition: isBugCondition(input) donde input.action == "generateFrontend" AND entities[].fields == undefined_
    - _Expected_Behavior: getEntities() retorna objetos { name, fields: [{ name, type, required, validations }] }_
    - _Preservation: Los nombres de entidades deben seguir siendo correctos (Req 3.1)_
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.7_

  - [x] 3.2 Actualizar `loadEntities()` en `frontendStore.js` para almacenar datos de campos
    - Modificar el mapeo de la respuesta para almacenar el objeto completo de cada entidad incluyendo `name` y `fields`
    - Asegurar que `entity.fields` esté disponible cuando `generate()` construye los `entitySchemas`
    - _Bug_Condition: loadEntities() mapea a { name } descartando campos_
    - _Expected_Behavior: loadEntities() almacena { name, fields, fieldCount } para cada entidad_
    - _Preservation: La interfaz del store (selectedEntities, toggleEntity, etc.) no debe cambiar_
    - _Requirements: 2.2, 2.3_

  - [x] 3.3 Proteger rutas de entidades con auth en `generateApp()`
    - En `admin-panel/src/generators/frontendCode.js`, modificar `generateApp()` para envolver las rutas de entidades en verificación de token
    - Usar el patrón `token ? <Component /> : <Navigate to="/login" />` para cada ruta de entidad, igual que el Dashboard
    - _Bug_Condition: generateApp() genera rutas de entidades sin verificación de token_
    - _Expected_Behavior: Todas las rutas de entidades redirigen a /login si no hay token_
    - _Preservation: La ruta del Dashboard debe seguir protegida igual que antes (Req 3.3, 3.4)_
    - _Requirements: 2.5, 2.6, 3.3, 3.4_

  - [x] 3.4 Verificar que el test de exploración del bug ahora pasa
    - **Property 1: Expected Behavior** - Campos de Entidades en Respuesta y Rutas Protegidas
    - **IMPORTANTE**: Re-ejecutar los MISMOS tests de la tarea 1 — NO escribir tests nuevos
    - El test de la tarea 1 codifica el comportamiento esperado
    - Cuando este test pase, confirma que el comportamiento esperado se satisface
    - Ejecutar tests de exploración de la tarea 1
    - **RESULTADO ESPERADO**: Tests PASAN (confirma que el bug está corregido)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [x] 3.5 Verificar que los tests de preservación siguen pasando
    - **Property 2: Preservation** - Archivos Base, Componentes y Dashboard Sin Cambios
    - **IMPORTANTE**: Re-ejecutar los MISMOS tests de la tarea 2 — NO escribir tests nuevos
    - Ejecutar tests de preservación de la tarea 2
    - **RESULTADO ESPERADO**: Tests PASAN (confirma que no hay regresiones)
    - Confirmar que todos los tests siguen pasando después del fix

- [x] 4. Checkpoint - Asegurar que todos los tests pasan
  - Ejecutar la suite completa de tests del backend: `npm test` (Jest)
  - Ejecutar la suite completa de tests del admin-panel: `npx vitest --run` en `admin-panel/`
  - Verificar que no hay regresiones en tests existentes (`AdminController.test.js`, `dockerConfig.test.js`)
  - Asegurar que todos los tests pasan. Preguntar al usuario si surgen dudas.
