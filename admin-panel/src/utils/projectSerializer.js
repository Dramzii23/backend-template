/**
 * Utilidades de serialización y funciones auxiliares para proyectos.
 * Funciones puras para serializar, deserializar y transformar datos de proyecto.
 */

/**
 * Entidades base precargadas al crear un nuevo proyecto.
 */
export const BASE_ENTITIES = [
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

/**
 * Serializa un proyecto a JSON string.
 * @param {object} project - Objeto proyecto a serializar.
 * @returns {string} JSON string del proyecto.
 */
export function serializeProject(project) {
  return JSON.stringify(project);
}

/**
 * Deserializa un JSON string a un objeto proyecto, aplicando valores por defecto.
 * @param {string} jsonString - JSON string a parsear.
 * @returns {object} Objeto proyecto con valores por defecto aplicados.
 */
export function deserializeProject(jsonString) {
  const data = JSON.parse(jsonString);
  return applyDefaults(data);
}

/**
 * Aplica valores por defecto para campos faltantes de un proyecto.
 * @param {object} data - Datos parciales de un proyecto.
 * @returns {object} Proyecto con todos los campos garantizados.
 */
export function applyDefaults(data) {
  return {
    id: data.id || `proj_${Date.now()}`,
    name: data.name || 'Sin nombre',
    createdAt: data.createdAt || new Date().toISOString(),
    entities: Array.isArray(data.entities) ? data.entities : [],
    dockerConfig: data.dockerConfig || null,
    connectionConfig: data.connectionConfig || null,
  };
}

/**
 * Transforma un nombre a formato kebab-case.
 * - Convierte a minúsculas
 * - Reemplaza espacios y caracteres especiales por guiones
 * - Elimina guiones consecutivos
 * - Elimina guiones al inicio y final
 * @param {string} name - Nombre a transformar.
 * @returns {string} Nombre en kebab-case.
 */
export function toKebabCase(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
