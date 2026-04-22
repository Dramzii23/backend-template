# Documento de Requisitos — Project Manager

## Introducción

El Project Manager es un módulo nuevo del panel de administración que permite a los usuarios crear, gestionar y alternar entre múltiples proyectos backend. Cada proyecto encapsula una colección de esquemas de entidades, configuración de conexión y configuración Docker. El módulo se integra con los módulos existentes (Entity Generator, Docker Exporter, Frontend Generator) para que operen dentro del contexto del proyecto seleccionado. Los proyectos se persisten en localStorage siguiendo el patrón ya establecido por el Apps Manager.

## Glosario

- **Project_Manager**: Módulo del panel de administración que gestiona el ciclo de vida completo de proyectos backend (creación, edición, selección, eliminación, exportación).
- **Proyecto**: Unidad de trabajo que agrupa un nombre, esquemas de entidades, configuración de conexión y configuración Docker. Se identifica por un ID único.
- **Proyecto_Activo**: El proyecto actualmente seleccionado cuyo estado se carga en todos los stores del panel de administración (entityStore, dockerStore, frontendStore, connectionStore).
- **Esquema_de_Entidad**: Objeto que define una entidad backend con nombre y campos, compatible con el formato del entityStore existente.
- **Entidades_Base**: Conjunto mínimo de entidades (User, Auth) que se incluyen automáticamente al crear un nuevo proyecto.
- **Project_Store**: Store de Zustand que gestiona el estado de los proyectos, su persistencia y la sincronización con otros stores.
- **Panel_de_Administración**: Aplicación React/Vite que sirve como interfaz de administración del backend template.
- **Sidebar**: Componente de navegación lateral del Panel_de_Administración que contiene los enlaces a cada módulo.

## Requisitos

### Requisito 1: Creación de Proyectos

**User Story:** Como desarrollador, quiero crear nuevos proyectos backend con un nombre descriptivo, para poder organizar diferentes aplicaciones de forma independiente.

#### Criterios de Aceptación

1. WHEN el usuario envía el formulario de creación con un nombre válido, THE Project_Manager SHALL crear un nuevo Proyecto con un ID único, el nombre proporcionado, una marca de tiempo de creación y las Entidades_Base (User, Auth) precargadas.
2. WHEN el usuario envía el formulario de creación con un nombre vacío o compuesto solo por espacios, THE Project_Manager SHALL mostrar un mensaje de error de validación y no crear el Proyecto.
3. WHEN un nuevo Proyecto es creado, THE Project_Manager SHALL establecer ese Proyecto como Proyecto_Activo automáticamente.
4. THE Project_Manager SHALL generar un ID único para cada Proyecto utilizando el formato `proj_` seguido de un timestamp.

### Requisito 2: Persistencia de Proyectos

**User Story:** Como desarrollador, quiero que mis proyectos se guarden automáticamente, para no perder mi trabajo al cerrar el navegador.

#### Criterios de Aceptación

1. WHEN un Proyecto es creado, actualizado o eliminado, THE Project_Store SHALL persistir la lista completa de proyectos en localStorage bajo la clave `admin_projects`.
2. WHEN el Panel_de_Administración se carga, THE Project_Store SHALL restaurar la lista de proyectos desde localStorage.
3. IF localStorage no contiene datos de proyectos o los datos están corruptos, THEN THE Project_Store SHALL inicializar una lista vacía de proyectos sin generar errores visibles al usuario.
4. WHEN un Proyecto es modificado (entidades añadidas, configuración cambiada), THE Project_Store SHALL persistir los cambios inmediatamente en localStorage.

### Requisito 3: Listado de Proyectos

**User Story:** Como desarrollador, quiero ver una lista de todos mis proyectos guardados, para poder navegar y gestionar mis aplicaciones.

#### Criterios de Aceptación

1. THE Project_Manager SHALL mostrar una lista de todos los proyectos guardados con nombre, fecha de creación y cantidad de entidades de cada Proyecto.
2. WHEN no existen proyectos guardados, THE Project_Manager SHALL mostrar un estado vacío con un mensaje indicativo y un botón para crear el primer proyecto.
3. WHEN la lista contiene proyectos, THE Project_Manager SHALL ordenar los proyectos por fecha de creación descendente (más recientes primero).

### Requisito 4: Selección y Cambio de Proyecto Activo

**User Story:** Como desarrollador, quiero alternar entre proyectos, para poder trabajar en diferentes aplicaciones sin perder el progreso de cada una.

#### Criterios de Aceptación

1. WHEN el usuario selecciona un Proyecto de la lista, THE Project_Manager SHALL establecer ese Proyecto como Proyecto_Activo.
2. WHEN un Proyecto es establecido como Proyecto_Activo, THE Project_Store SHALL cargar los esquemas de entidades del Proyecto en el entityStore.
3. WHEN un Proyecto es establecido como Proyecto_Activo, THE Project_Store SHALL cargar la configuración Docker del Proyecto en el dockerStore.
4. WHEN un Proyecto es establecido como Proyecto_Activo, THE Project_Store SHALL cargar la configuración de conexión del Proyecto en el connectionStore.
5. WHEN el usuario cambia de Proyecto_Activo, THE Project_Store SHALL guardar el estado actual del Proyecto_Activo anterior antes de cargar el nuevo proyecto.
6. THE Project_Manager SHALL indicar visualmente en la lista cuál es el Proyecto_Activo actual.

### Requisito 5: Gestión de Entidades dentro de un Proyecto

**User Story:** Como desarrollador, quiero añadir y gestionar entidades dentro de cada proyecto, para definir la estructura de datos de mi aplicación.

#### Criterios de Aceptación

1. WHEN el usuario añade una entidad mediante el Entity Generator mientras un Proyecto_Activo existe, THE Project_Store SHALL agregar el Esquema_de_Entidad al Proyecto_Activo y persistir el cambio.
2. WHEN el usuario elimina una entidad del Proyecto_Activo, THE Project_Store SHALL remover el Esquema_de_Entidad del Proyecto y persistir el cambio.
3. THE Project_Manager SHALL mostrar la lista de entidades del Proyecto_Activo en el detalle del proyecto.
4. WHEN no existe un Proyecto_Activo, THE Entity Generator SHALL operar en modo independiente sin asociar entidades a un proyecto.

### Requisito 6: Exportación de Proyectos

**User Story:** Como desarrollador, quiero exportar un proyecto completo como archivo ZIP, para poder desplegar o compartir mi aplicación.

#### Criterios de Aceptación

1. WHEN el usuario solicita exportar un Proyecto, THE Project_Manager SHALL generar un archivo ZIP que contenga la configuración Docker y los archivos generados para todas las entidades del Proyecto.
2. WHEN el usuario solicita exportar un Proyecto que no tiene entidades (aparte de las Entidades_Base), THE Project_Manager SHALL mostrar una advertencia indicando que el proyecto tiene contenido mínimo antes de proceder con la exportación.
3. WHEN la exportación se completa, THE Project_Manager SHALL descargar el archivo ZIP con el nombre del Proyecto en formato kebab-case.
4. IF la generación del archivo ZIP falla, THEN THE Project_Manager SHALL mostrar un mensaje de error descriptivo al usuario.

### Requisito 7: Eliminación de Proyectos

**User Story:** Como desarrollador, quiero eliminar proyectos que ya no necesito, para mantener mi espacio de trabajo organizado.

#### Criterios de Aceptación

1. WHEN el usuario solicita eliminar un Proyecto, THE Project_Manager SHALL mostrar un diálogo de confirmación antes de proceder.
2. WHEN el usuario confirma la eliminación, THE Project_Manager SHALL remover el Proyecto de la lista y persistir el cambio en localStorage.
3. WHEN el Proyecto eliminado es el Proyecto_Activo, THE Project_Manager SHALL desestablecer el Proyecto_Activo y limpiar los stores relacionados (entityStore, dockerStore, connectionStore).
4. WHEN el usuario cancela la eliminación, THE Project_Manager SHALL mantener el Proyecto sin cambios.

### Requisito 8: Integración con la Navegación del Panel

**User Story:** Como desarrollador, quiero acceder al Project Manager desde la barra lateral, para tener una navegación consistente con el resto del panel.

#### Criterios de Aceptación

1. THE Sidebar SHALL incluir un enlace al Project_Manager con un icono representativo y la etiqueta "Proyectos".
2. THE Panel_de_Administración SHALL registrar una ruta `/projects` que renderice el componente del Project_Manager.
3. WHEN un Proyecto_Activo existe, THE Sidebar SHALL mostrar el nombre del Proyecto_Activo de forma visible para que el usuario sepa en qué proyecto está trabajando.

### Requisito 9: Integración con Módulos Existentes

**User Story:** Como desarrollador, quiero que los módulos existentes (Docker Exporter, Frontend Generator) trabajen dentro del contexto del proyecto seleccionado, para que la generación de código sea coherente con mi proyecto.

#### Criterios de Aceptación

1. WHEN un Proyecto_Activo existe y el usuario genera una configuración Docker, THE Docker Exporter SHALL utilizar las entidades del Proyecto_Activo como contexto para la generación.
2. WHEN un Proyecto_Activo existe y el usuario genera un frontend, THE Frontend Generator SHALL utilizar las entidades del Proyecto_Activo como fuente de datos en lugar de consultar la API del backend.
3. WHEN no existe un Proyecto_Activo, THE Docker Exporter y THE Frontend Generator SHALL operar en su modo actual sin cambios (consultando la API del backend).

### Requisito 10: Exportación e Importación de Proyectos como JSON

**User Story:** Como desarrollador, quiero exportar e importar proyectos como archivos JSON, para poder hacer respaldo o compartir configuraciones de proyecto.

#### Criterios de Aceptación

1. WHEN el usuario solicita exportar un Proyecto como JSON, THE Project_Manager SHALL generar un archivo JSON con toda la configuración del Proyecto y descargarlo con el nombre del proyecto en formato kebab-case.
2. WHEN el usuario importa un archivo JSON válido que contiene un Proyecto, THE Project_Manager SHALL crear un nuevo Proyecto con un ID único y los datos del archivo importado.
3. IF el archivo JSON importado no contiene un campo `name` válido, THEN THE Project_Manager SHALL mostrar un mensaje de error indicando que el archivo es inválido.
4. IF el archivo JSON importado tiene un formato incorrecto o no es parseable, THEN THE Project_Manager SHALL mostrar un mensaje de error descriptivo sin afectar los proyectos existentes.

### Requisito 11: Serialización y Deserialización de Proyectos

**User Story:** Como desarrollador, quiero que los datos de mis proyectos se serialicen y deserialicen correctamente, para garantizar la integridad de los datos al guardar y restaurar.

#### Criterios de Aceptación

1. THE Project_Store SHALL serializar cada Proyecto a formato JSON para su almacenamiento en localStorage.
2. THE Project_Store SHALL deserializar los datos JSON de localStorage a objetos Proyecto válidos al restaurar.
3. FOR ALL Proyectos válidos, serializar y luego deserializar un Proyecto SHALL producir un objeto equivalente al original (propiedad round-trip).
4. IF un campo obligatorio (id, name, createdAt, entities) falta en los datos deserializados, THEN THE Project_Store SHALL asignar valores por defecto apropiados en lugar de fallar.
