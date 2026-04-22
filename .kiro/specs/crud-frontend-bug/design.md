# Bugfix de CRUD Frontend — Diseño

## Resumen

El frontend generado por el Frontend Generator produce páginas CRUD vacías (sin columnas en tablas, sin campos en formularios) y no protege las rutas de entidades con autenticación. Esto se debe a tres defectos interrelacionados:

1. El endpoint `GET /api/admin/entities` solo retorna nombres de entidades (leyendo nombres de archivo) sin parsear los esquemas Mongoose para extraer información de campos.
2. `frontendStore.js` mapea la respuesta a objetos `{ name }` sin almacenar datos de campos.
3. `generateApp()` en `frontendCode.js` genera rutas de entidades fuera de la verificación de `token`, permitiendo acceso sin autenticación.

La estrategia de fix es: (a) parsear las definiciones de esquema Mongoose en `getEntities()` para retornar campos con tipo, required y validaciones, (b) actualizar `frontendStore.js` para almacenar esos campos, y (c) envolver las rutas de entidades en la verificación de token en `generateApp()`.

## Glosario

- **Bug_Condition (C)**: La condición que dispara el bug — cuando el frontend generator solicita entidades y genera páginas CRUD, los campos están vacíos y las rutas no están protegidas
- **Property (P)**: El comportamiento deseado — las entidades incluyen información de campos y las rutas de entidades requieren autenticación
- **Preservation**: El comportamiento existente que debe permanecer sin cambios — nombres de entidades retornados correctamente, login funcional, dashboard protegido, generación de archivos base
- **getEntities()**: La función en `src/controllers/AdminController.js` que lista las entidades registradas leyendo el directorio `src/models/`
- **loadEntities()**: La función en `admin-panel/src/stores/frontendStore.js` que carga entidades desde el backend y las almacena en el estado del store
- **generateApp()**: La función en `admin-panel/src/generators/frontendCode.js` que genera el componente `App.jsx` con las rutas de React Router
- **toPlural()**: Función helper duplicada en `entityStore.js` y `frontendCode.js` que convierte nombres de entidad a plural
- **entitySchemas**: Array de objetos `{ entityName, fields }` usado por el generador de frontend para crear páginas CRUD

## Detalles del Bug

### Condición del Bug

El bug se manifiesta cuando un usuario genera un proyecto frontend usando el Frontend Generator. El endpoint `getEntities()` solo retorna nombres de archivo sin parsear los esquemas Mongoose, `frontendStore.js` no almacena campos, y `generateApp()` no protege las rutas de entidades con autenticación.

**Especificación Formal:**
```
FUNCTION isBugCondition(input)
  INPUT: input de tipo { action: string, entities: Array, authenticated: boolean }
  OUTPUT: boolean

  // Bug 1 & 2: Campos vacíos en generación CRUD
  condicionCamposVacios := input.action == "generateFrontend"
    AND input.entities.length > 0
    AND PARA_TODA entidad EN input.entities:
        entidad.fields == undefined OR entidad.fields.length == 0

  // Bug 3: Rutas de entidades sin protección de auth
  condicionSinAuth := input.action == "navigateToEntityRoute"
    AND input.authenticated == false
    AND rutaEntidadAccesibleSinToken(input.route)

  RETURN condicionCamposVacios OR condicionSinAuth
END FUNCTION
```

### Ejemplos

- **Ejemplo 1**: El usuario selecciona "Product" y genera el frontend. La página `ProductList` se renderiza con una tabla sin columnas porque `entity.fields` es `[]`. **Esperado**: La tabla muestra columnas "Name" y "Category" correspondientes al esquema de Product.
- **Ejemplo 2**: El usuario selecciona "Task" y genera el frontend. El formulario `TaskForm` se renderiza sin campos de entrada. **Esperado**: El formulario muestra inputs para "Title", "Description", select para "Status" y "Priority", date picker para "DueDate".
- **Ejemplo 3**: Un usuario no autenticado navega a `/products` en el frontend generado. La página se renderiza (vacía) y la llamada API falla con 401. **Esperado**: El usuario es redirigido a `/login`.
- **Ejemplo 4 (edge case)**: Un modelo tiene un campo `ObjectId` con `ref`. **Esperado**: El campo se retorna con `type: "ObjectId"` y `ref: "User"`.

## Comportamiento Esperado

### Requisitos de Preservación

**Comportamientos Sin Cambios:**
- Los nombres de entidades en la respuesta de `GET /api/admin/entities` deben seguir siendo correctos
- El flujo de login/register en el frontend generado debe continuar funcionando
- El Dashboard debe seguir protegido por autenticación (redirige a login si no hay token)
- La generación de archivos base del proyecto (package.json, vite.config.js, componentes reutilizables) no debe cambiar
- El endpoint `POST /api/admin/generate-entity` del Entity Generator no debe verse afectado
- Los componentes de formulario deben seguir generando selects para campos con enum, checkboxes para Boolean, etc.

**Alcance:**
Todos los inputs que NO involucren la generación de páginas CRUD con campos de entidad o la navegación a rutas de entidades sin autenticación deben ser completamente no afectados por este fix. Esto incluye:
- Generación de archivos base (package.json, vite.config.js, main.jsx)
- Generación de páginas de auth (Login, Register)
- Generación del Dashboard
- Generación de componentes reutilizables (Navbar, Sidebar, DataTable, FormField, Layout)
- Operaciones del Entity Generator (POST /api/admin/generate-entity)

## Causa Raíz Hipotética

Basado en el análisis del código, las causas raíz son:

1. **getEntities() no parsea esquemas Mongoose**: La función en `AdminController.js` (líneas 45-56) solo lee nombres de archivo con `fs.readdirSync()` y retorna un array de strings. No hace `require()` de los modelos ni inspecciona `Model.schema.paths` para extraer información de campos. Esto es la causa raíz principal del bug de campos vacíos.

2. **frontendStore.js descarta datos de campos**: `loadEntities()` (líneas 18-27) mapea la respuesta a `{ name }` sin considerar que el backend podría retornar datos adicionales. Incluso si el backend retornara campos, el store los descartaría.

3. **generateApp() no envuelve rutas de entidades en verificación de token**: En `frontendCode.js` (líneas 140-155), las rutas de entidades se generan como `<Route>` directos dentro del `<Layout>`, al mismo nivel que el Dashboard. Pero el Dashboard tiene `element={token ? <Dashboard /> : <Navigate to="/login" />}` mientras que las rutas de entidades tienen `element={<ProductList />}` sin verificación de token.

4. **toPlural() duplicada**: La función existe en `entityStore.js` (líneas 14-21) y `frontendCode.js` (líneas 17-23) con implementación idéntica. Esto no causa un bug funcional actualmente pero crea riesgo de divergencia si una se modifica sin la otra.

## Propiedades de Correctitud

Property 1: Bug Condition - Campos de Entidades en Respuesta del API

_Para cualquier_ conjunto de modelos Mongoose en `src/models/`, cuando se llama a `GET /api/admin/entities`, la respuesta DEBERÁ incluir para cada entidad un objeto con `name` (string) y `fields` (array), donde cada campo contiene al menos `name` (string) y `type` (string), y opcionalmente `required` (boolean) y `validations` (object).

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

Property 2: Bug Condition - Rutas de Entidades Protegidas por Auth

_Para cualquier_ conjunto de entidades pasado a `generateApp()`, el código JSX generado para `App.jsx` DEBERÁ envolver todas las rutas de entidades en una verificación de token, de modo que si `token` es falsy, el usuario sea redirigido a `/login` en lugar de renderizar el componente de la entidad.

**Validates: Requirements 2.5, 2.6**

Property 3: Preservation - Nombres de Entidades y Archivos Base

_Para cualquier_ input donde la condición del bug NO aplique (generación de archivos base, componentes reutilizables, páginas de auth), la función corregida DEBERÁ producir exactamente el mismo resultado que la función original, preservando la generación de package.json, vite.config.js, Login, Register, Dashboard, Navbar, Sidebar, DataTable, FormField y Layout.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7**

## Implementación del Fix

### Cambios Requeridos

Asumiendo que nuestro análisis de causa raíz es correcto:

**Archivo**: `src/controllers/AdminController.js`

**Función**: `getEntities()`

**Cambios Específicos**:
1. **Parsear esquemas Mongoose**: En lugar de solo retornar nombres de archivo, hacer `require()` de cada modelo y acceder a `Model.schema.paths` para extraer la definición de campos.
2. **Extraer información de campos**: Para cada path del esquema (excluyendo `_id`, `__v`, `createdAt`, `updatedAt`), extraer:
   - `name`: nombre del campo
   - `type`: tipo de Mongoose (String, Number, Boolean, Date, ObjectId)
   - `required`: si el campo es requerido
   - `validations`: objeto con enum, minlength, maxlength, min, max, match, ref
3. **Mantener compatibilidad**: La respuesta debe seguir incluyendo los nombres de entidades, pero ahora como objetos con campos adicionales.

**Archivo**: `admin-panel/src/stores/frontendStore.js`

**Función**: `loadEntities()`

**Cambios Específicos**:
4. **Almacenar datos completos**: Actualizar el mapeo de la respuesta para almacenar el objeto completo de cada entidad (incluyendo `name` y `fields`) en lugar de solo `{ name }`.

**Archivo**: `admin-panel/src/generators/frontendCode.js`

**Función**: `generateApp()`

**Cambios Específicos**:
5. **Proteger rutas de entidades con auth**: Envolver las rutas de entidades en la misma verificación de `token` que usa el Dashboard, usando el patrón ternario `token ? <Component /> : <Navigate to="/login" />` para cada ruta de entidad.

**Refactoring adicional** (opcional):
6. **Extraer toPlural() a módulo compartido**: Mover la función `toPlural()` a un archivo utilitario compartido e importarla desde `entityStore.js` y `frontendCode.js` para eliminar la duplicación.

## Estrategia de Testing

### Enfoque de Validación

La estrategia de testing sigue un enfoque de dos fases: primero, generar contraejemplos que demuestren el bug en el código sin corregir, luego verificar que el fix funciona correctamente y preserva el comportamiento existente.

### Exploración de la Condición del Bug

**Objetivo**: Generar contraejemplos que demuestren el bug ANTES de implementar el fix. Confirmar o refutar el análisis de causa raíz.

**Plan de Test**: Escribir tests que llamen a `getEntities()` con modelos Mongoose reales y verifiquen la estructura de la respuesta. Ejecutar estos tests en el código SIN CORREGIR para observar fallos.

**Casos de Test**:
1. **Test de campos de Product**: Llamar a `getEntities()` y verificar que Product tiene campos `name` y `category` con tipos correctos (fallará en código sin corregir — retorna solo string)
2. **Test de campos de Task**: Verificar que Task tiene campos `title`, `description`, `status`, `priority`, `dueDate`, `userId` (fallará en código sin corregir)
3. **Test de validaciones enum**: Verificar que el campo `category` de Product tiene `validations.enum` con `['electronics', 'clothing', 'food', 'general']` (fallará en código sin corregir)
4. **Test de rutas protegidas**: Generar `App.jsx` y verificar que las rutas de entidades incluyen verificación de token (fallará en código sin corregir)

**Contraejemplos Esperados**:
- `getEntities()` retorna `{ entities: ['Product', 'Task', 'User'] }` (array de strings) en lugar de objetos con campos
- `generateApp()` genera `<Route path="/products" element={<ProductList />} />` sin verificación de token

### Fix Checking

**Objetivo**: Verificar que para todos los inputs donde la condición del bug aplica, la función corregida produce el comportamiento esperado.

**Pseudocódigo:**
```
PARA TODO input DONDE isBugCondition(input) HACER
  resultado := getEntities_fixed()
  ASSERT resultado.entities ES Array de objetos
  PARA TODA entidad EN resultado.entities HACER
    ASSERT entidad.name ES string no vacío
    ASSERT entidad.fields ES Array
    PARA TODO campo EN entidad.fields HACER
      ASSERT campo.name ES string no vacío
      ASSERT campo.type EN ['String', 'Number', 'Boolean', 'Date', 'ObjectId']
    FIN PARA
  FIN PARA

  appCode := generateApp_fixed(entities)
  PARA TODA ruta de entidad EN appCode HACER
    ASSERT ruta CONTIENE verificación de token
  FIN PARA
FIN PARA
```

### Preservation Checking

**Objetivo**: Verificar que para todos los inputs donde la condición del bug NO aplica, la función corregida produce el mismo resultado que la función original.

**Pseudocódigo:**
```
PARA TODO input DONDE NOT isBugCondition(input) HACER
  ASSERT generateFrontendProject_original(input) = generateFrontendProject_fixed(input)
FIN PARA
```

**Enfoque de Testing**: Se recomienda property-based testing para preservation checking porque:
- Genera muchos casos de test automáticamente a través del dominio de inputs
- Detecta edge cases que tests unitarios manuales podrían omitir
- Provee garantías fuertes de que el comportamiento no cambia para inputs no afectados por el bug

**Plan de Test**: Observar el comportamiento en código SIN CORREGIR primero para archivos base y componentes, luego escribir property-based tests capturando ese comportamiento.

**Casos de Test**:
1. **Preservación de nombres de entidades**: Verificar que la respuesta del API sigue incluyendo los nombres correctos de entidades después del fix
2. **Preservación de archivos base**: Verificar que package.json, vite.config.js, main.jsx se generan idénticamente
3. **Preservación de Dashboard protegido**: Verificar que el Dashboard sigue requiriendo token para acceso
4. **Preservación de componentes de formulario**: Verificar que campos con enum siguen generando selects, Boolean genera checkboxes

### Unit Tests

- Test de parseo de esquema Mongoose para Product (2 campos: name String required, category String enum)
- Test de parseo de esquema Mongoose para Task (6 campos con tipos variados incluyendo ObjectId y Date)
- Test de parseo de esquema Mongoose para User (5 campos, excluyendo password con `select: false`)
- Test de exclusión de campos internos (_id, __v, createdAt, updatedAt)
- Test de `generateApp()` con rutas de entidades protegidas por token
- Test de `loadEntities()` almacenando campos correctamente

### Property-Based Tests

- Generar esquemas de entidad aleatorios con campos variados y verificar que `generateFrontendProject` produce páginas con columnas/inputs correspondientes a los campos
- Generar configuraciones aleatorias de entidades y verificar que los archivos base (package.json, vite.config, etc.) son idénticos con y sin el fix
- Generar conjuntos aleatorios de entidades y verificar que todas las rutas en `App.jsx` generado están protegidas por token

### Integration Tests

- Test de flujo completo: cargar entidades → seleccionar → generar → verificar que las páginas CRUD tienen campos
- Test de protección de rutas: verificar que el App.jsx generado redirige a login para todas las rutas de entidades cuando no hay token
- Test de preservación end-to-end: verificar que el frontend generado completo funciona correctamente con login, dashboard y páginas CRUD
