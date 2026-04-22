# Documento de Requisitos — Mejoras UX del Panel de Administración

## Introducción

Este documento define los requisitos para corregir bugs críticos y mejorar la experiencia de usuario (UX) del panel de administración. Los problemas fueron identificados mediante pruebas de usuario y análisis heurístico del código fuente. Abarcan desde un crash crítico en el Generador de Frontend hasta mejoras de navegación, guías contextuales y limpieza de estado entre proyectos.

## Glosario

- **Panel_Admin**: Aplicación React/Vite que sirve como interfaz de administración del backend.
- **Generador_Frontend**: Módulo que genera un proyecto React/Vite completo a partir de esquemas de entidad seleccionados (`FrontendGenerator.jsx` + `frontendCode.js`).
- **EntitySelector**: Componente que muestra tarjetas de entidades con checkbox para selección (`EntitySelector.jsx`).
- **Entidad_Proyecto**: Objeto de entidad almacenado en un proyecto con formato `{ entityName: string, fields: Array }`.
- **Entidad_Store**: Objeto de entidad normalizado en `frontendStore` con formato `{ name: string, fields: Array, fieldCount: number }`.
- **BASE_ENTITIES**: Conjunto de entidades precargadas al crear un proyecto (`User`, `Auth`), definidas en `projectSerializer.js`.
- **Entidad_CRUD**: Entidad que representa un recurso con operaciones Create, Read, Update, Delete. `Auth` NO es una Entidad_CRUD.
- **API_Explorer**: Página que permite explorar y probar endpoints del backend (`APIExplorer.jsx`).
- **RouteList**: Componente que muestra la lista de endpoints agrupados por recurso (`RouteList.jsx`).
- **RequestBuilder**: Componente que construye peticiones HTTP para probar endpoints (`RequestBuilder.jsx`).
- **Gestor_Conexiones**: Página que genera código cliente para conectar frontends al backend (`ConnectionManager.jsx`).
- **Dashboard**: Página principal que muestra estadísticas y estado del backend (`Dashboard.jsx`).
- **Menú_Contexto_Proyecto**: Componente de UI accesible globalmente que permite operaciones rápidas sobre proyectos (guardar, abrir, crear).
- **apiStore**: Store Zustand que gestiona rutas, peticiones y respuestas del API Explorer.
- **projectStore**: Store Zustand que gestiona proyectos y el proyecto activo.
- **frontendStore**: Store Zustand que gestiona entidades y generación de frontend.
- **Grupo_Endpoints**: Agrupación visual de endpoints por recurso en el RouteList.
- **Plantilla_Body**: JSON template auto-generado basado en el esquema de la entidad asociada a un endpoint.

## Requisitos

### Requisito 1: Corrección del crash en el Generador de Frontend con entidades de proyecto

**Historia de Usuario:** Como desarrollador, quiero que el Generador de Frontend funcione correctamente con entidades provenientes de un proyecto activo, para poder generar frontends sin errores.

#### Criterios de Aceptación

1. WHEN el Generador_Frontend recibe Entidad_Proyecto con formato `{ entityName, fields }`, THE Generador_Frontend SHALL mapear correctamente `entityName` al campo `name` en la Entidad_Store y preservar los campos `fields` y `fieldCount`.
2. WHEN la función `generate()` del frontendStore construye `entitySchemas`, THE frontendStore SHALL utilizar el campo `entityName` de cada Entidad_Store (mapeado desde `entity.name`) para construir el esquema `{ entityName: name, fields }`.
3. WHEN la función `generateFrontendProject` recibe un array de esquemas de entidad, THE Generador_Frontend SHALL pasar `entity.entityName` a las funciones `toPlural()`, `toCamelCase()` y `toKebabCase()` sin que el valor sea `undefined`.
4. WHEN el proyecto activo contiene la entidad "Auth" en BASE_ENTITIES, THE Generador_Frontend SHALL excluir "Auth" de la lista de entidades disponibles para generación, ya que Auth no es una Entidad_CRUD.
5. WHEN se muestran las tarjetas de entidad en el EntitySelector, THE EntitySelector SHALL mostrar el nombre de cada entidad de forma visible en la tarjeta, utilizando el campo `name` de la Entidad_Store.
6. IF la función `toPlural()` recibe un valor `undefined` o vacío, THEN THE Generador_Frontend SHALL lanzar un error descriptivo en lugar de un crash no controlado.

### Requisito 2: Menú contextual de proyecto accesible globalmente

**Historia de Usuario:** Como usuario del Panel_Admin, quiero acceder a operaciones de proyecto (guardar, abrir, crear) desde cualquier página, para no tener que navegar a la página de Proyectos cada vez.

#### Criterios de Aceptación

1. THE Panel_Admin SHALL mostrar un Menú_Contexto_Proyecto accesible desde la barra de navegación o sidebar en todas las páginas.
2. WHEN un proyecto está activo, THE Menú_Contexto_Proyecto SHALL mostrar el nombre del proyecto activo y ofrecer las opciones: "Guardar proyecto", "Cambiar proyecto" y "Crear nuevo proyecto".
3. WHEN ningún proyecto está activo, THE Menú_Contexto_Proyecto SHALL mostrar un indicador de "Sin proyecto activo" y ofrecer las opciones: "Abrir proyecto" y "Crear nuevo proyecto".
4. WHEN el usuario selecciona "Cambiar proyecto" en el Menú_Contexto_Proyecto, THE Panel_Admin SHALL mostrar una lista de proyectos existentes para selección rápida sin navegar a la página de Proyectos.
5. WHEN el usuario selecciona "Crear nuevo proyecto" en el Menú_Contexto_Proyecto, THE Panel_Admin SHALL navegar a la vista de creación de proyecto en la página de Proyectos.

### Requisito 3: Grupos de endpoints colapsables en el API Explorer

**Historia de Usuario:** Como desarrollador, quiero poder colapsar y expandir grupos de endpoints en el API Explorer, para enfocarme en los recursos que estoy probando.

#### Criterios de Aceptación

1. THE RouteList SHALL mostrar cada Grupo_Endpoints con un control de colapsar/expandir junto al título del grupo.
2. WHEN el usuario hace clic en el título de un Grupo_Endpoints, THE RouteList SHALL alternar la visibilidad de los endpoints dentro de ese grupo (colapsar si está expandido, expandir si está colapsado).
3. THE RouteList SHALL mostrar todos los Grupo_Endpoints expandidos por defecto al cargar la página.
4. WHILE un Grupo_Endpoints está colapsado, THE RouteList SHALL mostrar el título del grupo con un indicador visual del número de endpoints contenidos y un icono de dirección (▶ colapsado, ▼ expandido).
5. WHEN el usuario selecciona un endpoint dentro de un grupo, THE RouteList SHALL mantener ese grupo expandido independientemente de las acciones de colapsar/expandir en otros grupos.

### Requisito 4: Limpieza de endpoints al cambiar de proyecto

**Historia de Usuario:** Como usuario, quiero que al cambiar de proyecto los endpoints del API Explorer se actualicen, para no ver datos del proyecto anterior.

#### Criterios de Aceptación

1. WHEN el usuario cambia el proyecto activo mediante `setActiveProject`, THE apiStore SHALL limpiar el array `routes`, el `selectedRoute`, el `request` y el `response` a sus valores iniciales.
2. WHEN el usuario desactiva el proyecto activo mediante `clearActiveProject`, THE apiStore SHALL limpiar el array `routes`, el `selectedRoute`, el `request` y el `response` a sus valores iniciales.
3. WHEN el API Explorer se monta y hay un proyecto activo, THE API_Explorer SHALL recargar las rutas desde el backend automáticamente.
4. IF el backend no responde al recargar rutas después de un cambio de proyecto, THEN THE apiStore SHALL establecer `routes` como un array vacío y mostrar el estado vacío del RouteList.

### Requisito 5: Plantilla de body auto-generada en el RequestBuilder

**Historia de Usuario:** Como desarrollador, quiero que al seleccionar un endpoint POST/PUT el RequestBuilder me sugiera un JSON template basado en el esquema de la entidad, para saber qué campos incluir en la petición.

#### Criterios de Aceptación

1. WHEN el usuario selecciona un endpoint con método POST, PUT o PATCH, THE RequestBuilder SHALL generar una Plantilla_Body basada en el esquema de la entidad asociada al recurso del endpoint.
2. WHEN se genera una Plantilla_Body, THE RequestBuilder SHALL incluir todos los campos del esquema de la entidad con valores placeholder apropiados según el tipo de campo (String → `""`, Number → `0`, Boolean → `false`, Date → `"2024-01-01T00:00:00.000Z"`, ObjectId → `"<id>"`).
3. WHEN el usuario selecciona un endpoint cuyo recurso no tiene un esquema de entidad asociado, THE RequestBuilder SHALL mostrar el placeholder genérico `{ "key": "value" }` como comportamiento actual.
4. THE RequestBuilder SHALL mostrar un botón "Generar template" junto al textarea del body que permita regenerar la Plantilla_Body, sobrescribiendo el contenido actual del textarea.
5. WHEN se genera la Plantilla_Body, THE RequestBuilder SHALL excluir campos auto-generados como `_id`, `createdAt`, `updatedAt` y `__v` del template.

### Requisito 6: Explicaciones y guía en el Gestor de Conexiones

**Historia de Usuario:** Como usuario nuevo, quiero entender qué es el Gestor de Conexiones y cómo se diferencia del Generador de Frontend, para saber cuándo usar cada uno.

#### Criterios de Aceptación

1. THE Gestor_Conexiones SHALL mostrar una sección de explicación visible al cargar la página que describa su propósito: generar código cliente (API service + tipos) para conectar un frontend existente al backend.
2. THE Gestor_Conexiones SHALL incluir una nota que explique la diferencia con el Generador_Frontend: el Gestor_Conexiones genera solo el código de conexión (servicios API), mientras que el Generador_Frontend genera un proyecto frontend completo con UI.
3. THE Gestor_Conexiones SHALL mostrar un flujo de trabajo resumido con los pasos: (1) Configurar conexión, (2) Generar código cliente, (3) Descargar e integrar en el proyecto frontend existente.
4. WHEN el usuario no ha generado ningún código aún, THE Gestor_Conexiones SHALL mostrar la sección de explicación de forma prominente.
5. WHEN el usuario ya ha generado código, THE Gestor_Conexiones SHALL permitir colapsar la sección de explicación para maximizar el espacio de trabajo.

### Requisito 7: Guía de onboarding y explicaciones en el Dashboard

**Historia de Usuario:** Como usuario nuevo, quiero que el Dashboard me explique qué hace cada sección y cómo empezar, para orientarme rápidamente en el panel de administración.

#### Criterios de Aceptación

1. THE Dashboard SHALL mostrar una sección de bienvenida para usuarios nuevos que explique el propósito del Panel_Admin y los pasos recomendados para comenzar.
2. THE Dashboard SHALL incluir tooltips o descripciones breves en cada tarjeta de estadísticas que expliquen qué representa cada métrica (Status, Uptime, MongoDB, Entities, Endpoints, Saved Apps).
3. WHEN no hay proyecto activo, THE Dashboard SHALL mostrar un banner sugerente que invite al usuario a crear o abrir un proyecto como primer paso.
4. THE Dashboard SHALL mostrar la sección "Quick Actions" con descripciones breves de una línea debajo de cada acción que expliquen su función.
5. WHEN el usuario tiene al menos un proyecto activo, THE Dashboard SHALL mostrar información del proyecto activo (nombre, número de entidades) en una sección destacada.

### Requisito 8: Clarificación del flujo Frontend Generator → Conexión

**Historia de Usuario:** Como usuario, quiero entender si generar un frontend crea automáticamente una conexión o si debo hacerlo por separado, para no duplicar trabajo ni perder configuraciones.

#### Criterios de Aceptación

1. THE Generador_Frontend SHALL mostrar una nota informativa que explique que generar un frontend NO crea automáticamente una conexión en el Gestor_Conexiones.
2. THE Generador_Frontend SHALL incluir un enlace o botón que sugiera "Si necesitas solo el código de conexión API para un proyecto existente, usa el Gestor de Conexiones" con navegación directa.
3. THE Gestor_Conexiones SHALL incluir un enlace o botón que sugiera "Si necesitas un proyecto frontend completo con UI, usa el Generador de Frontend" con navegación directa.
4. WHEN el usuario genera un frontend exitosamente, THE Generador_Frontend SHALL mostrar un mensaje que indique los próximos pasos recomendados: descargar el proyecto y configurar la URL del backend.
5. WHEN el usuario genera código cliente exitosamente en el Gestor_Conexiones, THE Gestor_Conexiones SHALL mostrar un mensaje que indique los próximos pasos: integrar los archivos generados en el proyecto frontend existente.

### Requisito 9: Visibilidad del nombre de entidad en EntitySelector

**Historia de Usuario:** Como usuario, quiero ver el nombre de cada entidad en las tarjetas del EntitySelector, para saber qué estoy seleccionando.

#### Criterios de Aceptación

1. THE EntitySelector SHALL mostrar el nombre de la entidad (`entity.name`) de forma prominente en cada tarjeta de entidad, con un tamaño de fuente mayor que el conteo de campos.
2. WHEN las entidades provienen de un proyecto activo (formato Entidad_Proyecto), THE EntitySelector SHALL mostrar el nombre correctamente después del mapeo de `entityName` a `name` realizado en FrontendGenerator.jsx.
3. WHEN las entidades provienen del backend API (formato Entidad_Store), THE EntitySelector SHALL mostrar el nombre correctamente usando el campo `name`.
4. IF una entidad tiene el campo `name` como `undefined` o vacío, THEN THE EntitySelector SHALL mostrar un texto placeholder "Sin nombre" en lugar de un espacio vacío.
5. THE EntitySelector SHALL mostrar en cada tarjeta: checkbox de selección, nombre de la entidad y conteo de campos, en ese orden visual de arriba a abajo.
