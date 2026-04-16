import './FieldEditor.css'

const DATA_TYPES = ['String', 'Number', 'Boolean', 'Date', 'ObjectId', 'Array']
const RESERVED_NAMES = ['_id', '__v', 'createdAt', 'updatedAt']

export function validateCamelCase(name) {
  if (!name) return 'Field name is required'
  if (RESERVED_NAMES.includes(name)) return `"${name}" is a reserved name`
  if (!/^[a-z][a-zA-Z0-9]*$/.test(name)) return 'Must be camelCase (start lowercase, alphanumeric only)'
  return null
}

function FieldEditor({ field, index, onChange, onRemove, existingEntities }) {
  const nameError = field.name ? validateCamelCase(field.name) : null

  const handleChange = (key, value) => {
    onChange(index, { [key]: value })
  }

  const handleValidationChange = (key, value) => {
    onChange(index, {
      validations: { ...field.validations, [key]: value === '' ? null : value }
    })
  }

  const handleTypeChange = (type) => {
    const update = { type }
    if (type !== 'ObjectId') {
      update.ref = null
    }
    onChange(index, update)
  }

  const showStringValidations = field.type === 'String'
  const showNumberValidations = field.type === 'Number'
  const showRefSelector = field.type === 'ObjectId'

  return (
    <div className="field-editor" role="group" aria-label={`Field ${index + 1}`}>
      <div className="field-editor-header">
        <span>Field {index + 1}</span>
        <button
          type="button"
          className="field-remove-btn"
          onClick={() => onRemove(index)}
          aria-label={`Remove field ${index + 1}`}
          title="Remove field"
        >
          ✕
        </button>
      </div>

      <div className="field-row">
        <div className="field-group">
          <label htmlFor={`field-name-${index}`}>Field Name</label>
          <input
            id={`field-name-${index}`}
            type="text"
            value={field.name}
            onChange={(e) => handleChange('name', e.target.value)}
            placeholder="e.g. firstName"
            className={nameError ? 'field-error' : ''}
          />
          {nameError && <span className="field-error-msg">{nameError}</span>}
        </div>

        <div className="field-group">
          <label htmlFor={`field-type-${index}`}>Data Type</label>
          <select
            id={`field-type-${index}`}
            value={field.type}
            onChange={(e) => handleTypeChange(e.target.value)}
          >
            {DATA_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor={`field-default-${index}`}>Default Value</label>
          <input
            id={`field-default-${index}`}
            type="text"
            value={field.default ?? ''}
            onChange={(e) => handleChange('default', e.target.value || null)}
            placeholder="Optional"
          />
        </div>

        <div className="field-required-toggle">
          <input
            id={`field-required-${index}`}
            type="checkbox"
            checked={field.required}
            onChange={(e) => handleChange('required', e.target.checked)}
          />
          <label htmlFor={`field-required-${index}`}>Required</label>
        </div>
      </div>

      {showRefSelector && (
        <div className="field-row">
          <div className="field-group ref-selector">
            <label htmlFor={`field-ref-${index}`}>Reference Model</label>
            <select
              id={`field-ref-${index}`}
              value={field.ref || ''}
              onChange={(e) => handleChange('ref', e.target.value || null)}
            >
              <option value="">Select model...</option>
              {(existingEntities || []).map((entity) => (
                <option key={entity} value={entity}>{entity}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {(showStringValidations || showNumberValidations) && (
        <div className="field-validations">
          <div className="field-validations-title">Validation Constraints</div>
          <div className="validation-row">
            {showStringValidations && (
              <>
                <div className="validation-group">
                  <label htmlFor={`field-minlength-${index}`}>Min Length</label>
                  <input
                    id={`field-minlength-${index}`}
                    type="number"
                    value={field.validations?.minlength ?? ''}
                    onChange={(e) => handleValidationChange('minlength', e.target.value ? Number(e.target.value) : null)}
                    min="0"
                  />
                </div>
                <div className="validation-group">
                  <label htmlFor={`field-maxlength-${index}`}>Max Length</label>
                  <input
                    id={`field-maxlength-${index}`}
                    type="number"
                    value={field.validations?.maxlength ?? ''}
                    onChange={(e) => handleValidationChange('maxlength', e.target.value ? Number(e.target.value) : null)}
                    min="0"
                  />
                </div>
                <div className="validation-group">
                  <label htmlFor={`field-enum-${index}`}>Enum Values</label>
                  <input
                    id={`field-enum-${index}`}
                    type="text"
                    value={field.validations?.enum?.join(', ') ?? ''}
                    onChange={(e) => {
                      const val = e.target.value
                      handleValidationChange('enum', val ? val.split(',').map(s => s.trim()).filter(Boolean) : null)
                    }}
                    placeholder="val1, val2, val3"
                  />
                </div>
                <div className="validation-group">
                  <label htmlFor={`field-match-${index}`}>Regex Pattern</label>
                  <input
                    id={`field-match-${index}`}
                    type="text"
                    value={field.validations?.match ?? ''}
                    onChange={(e) => handleValidationChange('match', e.target.value || null)}
                    placeholder="/^[a-z]+$/i"
                  />
                </div>
              </>
            )}
            {showNumberValidations && (
              <>
                <div className="validation-group">
                  <label htmlFor={`field-min-${index}`}>Min</label>
                  <input
                    id={`field-min-${index}`}
                    type="number"
                    value={field.validations?.min ?? ''}
                    onChange={(e) => handleValidationChange('min', e.target.value ? Number(e.target.value) : null)}
                  />
                </div>
                <div className="validation-group">
                  <label htmlFor={`field-max-${index}`}>Max</label>
                  <input
                    id={`field-max-${index}`}
                    type="number"
                    value={field.validations?.max ?? ''}
                    onChange={(e) => handleValidationChange('max', e.target.value ? Number(e.target.value) : null)}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default FieldEditor
