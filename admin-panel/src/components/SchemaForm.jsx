import { useEffect } from 'react'
import useEntityStore from '../stores/entityStore'
import FieldEditor, { validateCamelCase } from './FieldEditor'
import './SchemaForm.css'

export function validatePascalCase(name) {
  if (!name) return 'Entity name is required'
  if (!/^[A-Z][a-zA-Z0-9]*$/.test(name)) return 'Must be PascalCase (start uppercase, alphanumeric only)'
  return null
}

function SchemaForm({ onPreview, onGenerate }) {
  const {
    schema,
    setEntityName,
    addField,
    updateField,
    removeField,
    existingEntities,
    loadEntities,
    generating,
  } = useEntityStore()

  useEffect(() => {
    loadEntities()
  }, [loadEntities])

  const entityNameError = schema.entityName ? validatePascalCase(schema.entityName) : null

  const hasFieldErrors = schema.fields.some(
    (f) => !f.name || validateCamelCase(f.name) !== null
  )

  const isValid = schema.entityName && !entityNameError && schema.fields.length > 0 && !hasFieldErrors

  return (
    <div className="schema-form">
      <div className="schema-form-header">
        <div className="entity-name-group">
          <label htmlFor="entity-name">Entity Name</label>
          <input
            id="entity-name"
            type="text"
            value={schema.entityName}
            onChange={(e) => setEntityName(e.target.value)}
            placeholder="e.g. Product"
            className={entityNameError ? 'entity-name-error' : ''}
          />
          {entityNameError && (
            <span className="entity-name-error-msg">{entityNameError}</span>
          )}
          {!entityNameError && (
            <span className="entity-name-hint">
              PascalCase format — starts with uppercase, alphanumeric only
            </span>
          )}
        </div>
        <div className="timestamps-note">
          ℹ️ Timestamps (createdAt, updatedAt) are included automatically.
        </div>
      </div>

      <div className="schema-fields-section">
        <h3>Fields</h3>
        {schema.fields.map((field, index) => (
          <FieldEditor
            key={index}
            field={field}
            index={index}
            onChange={updateField}
            onRemove={removeField}
            existingEntities={existingEntities}
          />
        ))}
      </div>

      <div className="schema-form-actions">
        <button type="button" className="add-field-btn" onClick={addField}>
          + Add Field
        </button>
        <button
          type="button"
          className="preview-btn"
          disabled={!isValid}
          onClick={onPreview}
        >
          👁️ Preview
        </button>
        <button
          type="button"
          className="generate-btn"
          disabled={!isValid || generating}
          onClick={onGenerate}
        >
          {generating ? '⏳ Generating...' : '⚙️ Generate'}
        </button>
      </div>
    </div>
  )
}

export default SchemaForm
