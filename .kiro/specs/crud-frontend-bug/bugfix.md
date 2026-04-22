# Documento de Requisitos del Bugfix

## Introducción

Las operaciones CRUD en el frontend generado no funcionan. Cuando el usuario genera un proyecto frontend y lo ejecuta, el login funciona correctamente, pero todas las páginas de entidades (Productos, Tareas, etc.) aparecen vacías — sin campos de formulario, sin columnas en las tablas, y las llamadas a la API pueden fallar. Esto se debe a tres defectos relacionados: (1) el endpoint `GET /api/admin/entities` no retorna la información de campos/esquema de las entidades, (2) las rutas de entidades en el `App.jsx` generado no están protegidas por autenticación, y (3) la función `toPlural()` está duplicada en múltiples archivos, creando riesgo de divergencia.

## Análisis del Bug

### Comportamiento Actual (Defecto)

1.1 CUANDO el frontend generator solicita las entidades vía `GET /api/admin/entities` ENTONCES el sistema solo retorna los nombres de las entidades (leyendo nombres de archivo de `src/models/`) sin incluir información de campos ni esquema

1.2 CUANDO `frontendStore.js` carga las entidades ENTONCES el sistema mapea la respuesta a objetos `{ name }` sin datos de campos, resultando en `entity.fields` siempre `undefined`

1.3 CUANDO `generate()` construye los `entitySchemas` para la generación ENTONCES el sistema usa `entity?.fields || []` que siempre evalúa a un array vacío porque los campos nunca fueron cargados

1.4 CUANDO las páginas CRUD son generadas con un array de campos vacío ENTONCES el sistema genera páginas de listado sin columnas en la tabla, formularios sin campos de entrada, y páginas de detalle sin información visible

1.5 CUANDO un usuario no autenticado navega a una ruta de entidad (ej. `/products`, `/products/new`) en el frontend generado ENTONCES el sistema renderiza la página sin verificar autenticación, porque las rutas de entidades en `generateApp()` no están envueltas en la verificación de `token`

1.6 CUANDO un usuario no autenticado accede a una página de entidad y esta intenta hacer llamadas a la API ENTONCES el sistema recibe errores 401 del backend porque las rutas del backend requieren autenticación vía `authMiddleware`

### Comportamiento Esperado (Correcto)

2.1 CUANDO el frontend generator solicita las entidades vía `GET /api/admin/entities` ENTONCES el sistema DEBERÁ retornar tanto los nombres de las entidades como la información de sus campos/esquema (nombre, tipo, required, validaciones)

2.2 CUANDO `frontendStore.js` carga las entidades ENTONCES el sistema DEBERÁ almacenar los datos completos de campos para cada entidad, incluyendo nombre, tipo, required y validaciones

2.3 CUANDO `generate()` construye los `entitySchemas` para la generación ENTONCES el sistema DEBERÁ usar los datos reales de campos cargados desde el backend, resultando en arrays de campos poblados

2.4 CUANDO las páginas CRUD son generadas con datos de campos reales ENTONCES el sistema DEBERÁ generar páginas de listado con columnas correspondientes a los campos de la entidad, formularios con campos de entrada apropiados para cada campo, y páginas de detalle mostrando todos los valores de campos

2.5 CUANDO un usuario no autenticado intenta navegar a una ruta de entidad en el frontend generado ENTONCES el sistema DEBERÁ redirigir al usuario a la página de login, igual que lo hace con la ruta del Dashboard

2.6 CUANDO un usuario autenticado navega a una ruta de entidad ENTONCES el sistema DEBERÁ renderizar la página normalmente con acceso completo a las operaciones CRUD

### Comportamiento Sin Cambios (Prevención de Regresión)

3.1 CUANDO el endpoint `GET /api/admin/entities` es llamado ENTONCES el sistema DEBERÁ CONTINUAR retornando los nombres de las entidades correctamente como lo hace actualmente

3.2 CUANDO el usuario hace login en el frontend generado ENTONCES el sistema DEBERÁ CONTINUAR autenticando correctamente y almacenando el token

3.3 CUANDO el usuario navega al Dashboard estando autenticado ENTONCES el sistema DEBERÁ CONTINUAR mostrando el dashboard con los conteos de entidades

3.4 CUANDO el usuario no autenticado intenta acceder al Dashboard ENTONCES el sistema DEBERÁ CONTINUAR redirigiendo a la página de login

3.5 CUANDO las entidades tienen campos con validaciones (enum, minlength, maxlength, etc.) ENTONCES el sistema DEBERÁ CONTINUAR generando los componentes de formulario apropiados (selects para enums, inputs con tipos correctos)

3.6 CUANDO el frontend generator genera archivos del proyecto (package.json, vite.config.js, componentes reutilizables) ENTONCES el sistema DEBERÁ CONTINUAR generando estos archivos correctamente sin cambios

3.7 CUANDO el Entity Generator del admin panel usa `POST /api/admin/generate-entity` ENTONCES el sistema DEBERÁ CONTINUAR funcionando correctamente sin verse afectado por los cambios en el endpoint de entidades
