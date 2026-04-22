import { create } from 'zustand';
import adminApi from '../services/adminApi';
import {
  toCamelCase,
  toPlural,
  generateModelTemplate,
  generateRepositoryTemplate,
  generateServiceTemplate,
  generateControllerTemplate,
  generateRoutesTemplate,
  generateValidatorsTemplate,
} from '../generators/entityTemplates';

function generateAppRegistrationTemplate(schema) {
  const { entityName } = schema;
  const camelName = toCamelCase(entityName);
  const plural = toPlural(camelName);
  return `// Add to src/app.js:\nconst ${camelName}Routes = require('./routes/${camelName}Routes');\napp.use('/api/${plural}', ${camelName}Routes);\n`;
}

const defaultField = () => ({
  name: '',
  type: 'String',
  required: false,
  default: null,
  ref: null,
  validations: {
    minlength: null,
    maxlength: null,
    min: null,
    max: null,
    enum: null,
    match: null,
  },
});

const useEntityStore = create((set, get) => ({
  schema: {
    entityName: '',
    fields: [defaultField()],
  },
  preview: null,
  generating: false,
  existingEntities: [],

  setEntityName: (name) => {
    set((state) => ({
      schema: { ...state.schema, entityName: name },
    }));
  },

  addField: () => {
    set((state) => ({
      schema: { ...state.schema, fields: [...state.schema.fields, defaultField()] },
    }));
  },

  updateField: (index, fieldUpdate) => {
    set((state) => {
      const fields = [...state.schema.fields];
      fields[index] = { ...fields[index], ...fieldUpdate };
      return { schema: { ...state.schema, fields } };
    });
  },

  removeField: (index) => {
    set((state) => ({
      schema: {
        ...state.schema,
        fields: state.schema.fields.filter((_, i) => i !== index),
      },
    }));
  },

  generatePreview: () => {
    const { schema } = get();
    const entityName = schema.entityName;
    const camelName = toCamelCase(entityName);

    const preview = {
      [`src/models/${entityName}.js`]: generateModelTemplate(schema),
      [`src/repositories/${entityName}Repository.js`]: generateRepositoryTemplate(schema),
      [`src/services/${entityName}Service.js`]: generateServiceTemplate(schema),
      [`src/controllers/${entityName}Controller.js`]: generateControllerTemplate(schema),
      [`src/routes/${camelName}Routes.js`]: generateRoutesTemplate(schema),
      [`src/validators/${camelName}Schemas.js`]: generateValidatorsTemplate(schema),
      ['src/app.js (registration)']: generateAppRegistrationTemplate(schema),
    };

    set({ preview });
  },

  confirmGeneration: async () => {
    const { schema } = get();
    set({ generating: true });
    try {
      const res = await adminApi.post('/api/admin/generate-entity', schema);
      set({ generating: false, preview: null });
      return res.data;
    } catch (error) {
      set({ generating: false });
      throw error;
    }
  },

  loadEntities: async () => {
    try {
      const res = await adminApi.get('/api/admin/entities');
      const entities = res.data.data?.entities || res.data.entities || [];
      set({ existingEntities: entities });
    } catch {
      // Silently fail — entities list is non-critical
    }
  },
}));

export default useEntityStore;
