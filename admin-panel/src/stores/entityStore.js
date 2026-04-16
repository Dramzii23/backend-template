import { create } from 'zustand';
import adminApi from '../services/adminApi';

/**
 * Client-side template generators mirroring the backend CodeGenerationService.
 * Used for preview only — actual file writing happens via POST /api/admin/generate-entity.
 */

function toCamelCase(name) {
  return name.charAt(0).toLowerCase() + name.slice(1);
}

function toPlural(name) {
  if (name.endsWith('s') || name.endsWith('x') || name.endsWith('z') || name.endsWith('ch') || name.endsWith('sh')) {
    return name + 'es';
  }
  if (name.endsWith('y') && !['a', 'e', 'i', 'o', 'u'].includes(name.charAt(name.length - 2).toLowerCase())) {
    return name.slice(0, -1) + 'ies';
  }
  return name + 's';
}

function generateModelTemplate(schema) {
  const { entityName, fields } = schema;
  const camelName = toCamelCase(entityName);

  const fieldDefs = fields.map(field => {
    const lines = [`    ${field.name}: {`];
    if (field.type === 'ObjectId') {
      lines.push(`      type: mongoose.Schema.Types.ObjectId,`);
      lines.push(`      ref: '${field.ref}',`);
    } else {
      lines.push(`      type: ${field.type},`);
    }
    if (field.required) lines.push(`      required: [true, '${field.name} is required'],`);
    if (field.default !== null && field.default !== undefined) {
      lines.push(`      default: ${typeof field.default === 'string' ? `'${field.default}'` : field.default},`);
    }
    if (field.validations) {
      if (field.validations.minlength != null) lines.push(`      minlength: [${field.validations.minlength}, '${field.name} must be at least ${field.validations.minlength} characters'],`);
      if (field.validations.maxlength != null) lines.push(`      maxlength: [${field.validations.maxlength}, '${field.name} cannot exceed ${field.validations.maxlength} characters'],`);
      if (field.validations.min != null) lines.push(`      min: [${field.validations.min}, '${field.name} must be at least ${field.validations.min}'],`);
      if (field.validations.max != null) lines.push(`      max: [${field.validations.max}, '${field.name} cannot exceed ${field.validations.max}'],`);
      if (field.validations.enum?.length) {
        const vals = field.validations.enum.map(v => `'${v}'`).join(', ');
        lines.push(`      enum: { values: [${vals}], message: '${field.name} must be one of: ${field.validations.enum.join(', ')}' },`);
      }
      if (field.validations.match) lines.push(`      match: [${field.validations.match}, '${field.name} format is invalid'],`);
    }
    if (field.type === 'String') lines.push(`      trim: true,`);
    lines.push(`    },`);
    return lines.join('\n');
  }).join('\n\n');

  return `const mongoose = require('mongoose');\n\nconst ${camelName}Schema = new mongoose.Schema(\n  {\n${fieldDefs}\n  },\n  {\n    timestamps: true,\n  }\n);\n\nmodule.exports = mongoose.model('${entityName}', ${camelName}Schema);\n`;
}

function generateRepositoryTemplate(schema) {
  const { entityName } = schema;
  const camelName = toCamelCase(entityName);
  return `const ${entityName} = require('../models/${entityName}');
const AppError = require('../utils/AppError');

class ${entityName}Repository {
  async create(data) {
    const ${camelName} = new ${entityName}(data);
    await ${camelName}.save();
    return ${camelName};
  }
  async findById(id) {
    return await ${entityName}.findById(id);
  }
  async findAll(filters = {}) {
    return await ${entityName}.find({}).sort({ createdAt: -1 }).limit(filters.limit || 50).skip(filters.skip || 0);
  }
  async count() {
    return await ${entityName}.countDocuments({});
  }
  async update(id, data) {
    return await ${entityName}.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  }
  async delete(id) {
    return await ${entityName}.findByIdAndDelete(id);
  }
}

module.exports = new ${entityName}Repository();
`;
}

function generateServiceTemplate(schema) {
  const { entityName } = schema;
  const camelName = toCamelCase(entityName);
  return `const ${entityName}Repository = require('../repositories/${entityName}Repository');
const logger = require('../config/logger');

class ${entityName}Service {
  async create(data) {
    const ${camelName} = await ${entityName}Repository.create(data);
    logger.info('${entityName} created', { id: ${camelName}._id });
    return ${camelName};
  }
  async getAll(filters = {}) {
    const ${camelName}s = await ${entityName}Repository.findAll(filters);
    const total = await ${entityName}Repository.count(filters);
    return { ${camelName}s, total, count: ${camelName}s.length };
  }
  async getById(id) { return await ${entityName}Repository.findById(id); }
  async update(id, data) {
    const ${camelName} = await ${entityName}Repository.update(id, data);
    logger.info('${entityName} updated', { id });
    return ${camelName};
  }
  async delete(id) {
    await ${entityName}Repository.delete(id);
    logger.info('${entityName} deleted', { id });
  }
}

module.exports = new ${entityName}Service();
`;
}

function generateControllerTemplate(schema) {
  const { entityName } = schema;
  const camelName = toCamelCase(entityName);
  const plural = toPlural(camelName);
  return `const ${entityName}Service = require('../services/${entityName}Service');
const { sendSuccess } = require('../utils/responses');

class ${entityName}Controller {
  async create(req, res, next) {
    try {
      const ${camelName} = await ${entityName}Service.create(req.body);
      sendSuccess(res, ${camelName}, '${entityName} created successfully', 201);
    } catch (error) { next(error); }
  }
  async getAll(req, res, next) {
    try {
      const result = await ${entityName}Service.getAll(req.query);
      sendSuccess(res, result.${camelName}s, '${entityName}s retrieved successfully');
    } catch (error) { next(error); }
  }
  async getById(req, res, next) {
    try {
      const ${camelName} = await ${entityName}Service.getById(req.params.id);
      sendSuccess(res, ${camelName}, '${entityName} retrieved successfully');
    } catch (error) { next(error); }
  }
  async update(req, res, next) {
    try {
      const ${camelName} = await ${entityName}Service.update(req.params.id, req.body);
      sendSuccess(res, ${camelName}, '${entityName} updated successfully');
    } catch (error) { next(error); }
  }
  async delete(req, res, next) {
    try {
      await ${entityName}Service.delete(req.params.id);
      sendSuccess(res, { id: req.params.id }, '${entityName} deleted successfully');
    } catch (error) { next(error); }
  }
}

module.exports = new ${entityName}Controller();
`;
}

function generateRoutesTemplate(schema) {
  const { entityName } = schema;
  const camelName = toCamelCase(entityName);
  return `const express = require('express');
const ${entityName}Controller = require('../controllers/${entityName}Controller');
const { authMiddleware } = require('../middleware/auth');
const { validateRequest, validateParams } = require('../middleware/validator');
const { create${entityName}Schema, update${entityName}Schema, ${camelName}IdSchema } = require('../validators/${camelName}Schemas');

const router = express.Router();

router.post('/', authMiddleware, validateRequest(create${entityName}Schema), (req, res, next) => ${entityName}Controller.create(req, res, next));
router.get('/', authMiddleware, (req, res, next) => ${entityName}Controller.getAll(req, res, next));
router.get('/:id', authMiddleware, validateParams(${camelName}IdSchema), (req, res, next) => ${entityName}Controller.getById(req, res, next));
router.put('/:id', authMiddleware, validateParams(${camelName}IdSchema), validateRequest(update${entityName}Schema), (req, res, next) => ${entityName}Controller.update(req, res, next));
router.delete('/:id', authMiddleware, validateParams(${camelName}IdSchema), (req, res, next) => ${entityName}Controller.delete(req, res, next));

module.exports = router;
`;
}

function generateValidatorsTemplate(schema) {
  const { entityName, fields } = schema;
  const camelName = toCamelCase(entityName);

  const buildJoi = (field, isCreate) => {
    let chain = '';
    switch (field.type) {
      case 'String': chain = 'Joi.string()'; break;
      case 'Number': chain = 'Joi.number()'; break;
      case 'Boolean': chain = 'Joi.boolean()'; break;
      case 'Date': chain = 'Joi.date()'; break;
      case 'ObjectId': chain = "Joi.string().regex(/^[0-9a-fA-F]{24}$/)"; break;
      case 'Array': chain = 'Joi.array()'; break;
      default: chain = 'Joi.any()';
    }
    if (field.validations) {
      if (field.validations.minlength != null) chain += `.min(${field.validations.minlength})`;
      if (field.validations.maxlength != null) chain += `.max(${field.validations.maxlength})`;
      if (field.validations.min != null) chain += `.min(${field.validations.min})`;
      if (field.validations.max != null) chain += `.max(${field.validations.max})`;
      if (field.validations.enum?.length) chain += `.valid(${field.validations.enum.map(v => `'${v}'`).join(', ')})`;
      if (field.validations.match) chain += `.pattern(${field.validations.match})`;
    }
    chain += isCreate && field.required ? '.required()' : '.optional()';
    return `  ${field.name}: ${chain}`;
  };

  const createFields = fields.map(f => buildJoi(f, true)).join(',\n');
  const updateFields = fields.map(f => buildJoi(f, false)).join(',\n');

  return `const Joi = require('joi');

const create${entityName}Schema = Joi.object({\n${createFields},\n});

const update${entityName}Schema = Joi.object({\n${updateFields},\n});

const ${camelName}IdSchema = Joi.object({
  id: Joi.string().required().regex(/^[0-9a-fA-F]{24}$/),
});

module.exports = { create${entityName}Schema, update${entityName}Schema, ${camelName}IdSchema };
`;
}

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
