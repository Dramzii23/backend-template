import { useEffect, useRef, useState } from 'react'
import './Pages.css'
import './ProjectManager.css'
import useProjectStore from '../stores/projectStore'
import { useTranslation } from '../i18n/useTranslation'
import { toKebabCase } from '../utils/projectSerializer'
import { exportFullProject } from '../services/exportService'

function ProjectManager() {
  const projects = useProjectStore((s) => s.projects)
  const activeProjectId = useProjectStore((s) => s.activeProjectId)
  const loadProjects = useProjectStore((s) => s.loadProjects)
  const createProject = useProjectStore((s) => s.createProject)
  const deleteProject = useProjectStore((s) => s.deleteProject)
  const setActiveProject = useProjectStore((s) => s.setActiveProject)
  const getActiveProject = useProjectStore((s) => s.getActiveProject)
  const exportProjectAsZip = useProjectStore((s) => s.exportProjectAsZip)
  const exportProjectAsJson = useProjectStore((s) => s.exportProjectAsJson)
  const importProjectFromJson = useProjectStore((s) => s.importProjectFromJson)
  const addEntityToProject = useProjectStore((s) => s.addEntityToProject)
  const updateEntityInProject = useProjectStore((s) => s.updateEntityInProject)
  const removeEntityFromProject = useProjectStore((s) => s.removeEntityFromProject)

  const [view, setView] = useState('list')
  const [projectName, setProjectName] = useState('')
  const [nameError, setNameError] = useState('')
  const [error, setError] = useState('')
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState(null)

  // Entity management state (Tasks 4.2, 4.3, 4.4)
  const [showAddEntity, setShowAddEntity] = useState(false)
  const [newEntityName, setNewEntityName] = useState('')
  const [newEntityFields, setNewEntityFields] = useState([{ name: '', type: 'String', required: false, validations: {} }])
  const [addEntityError, setAddEntityError] = useState('')
  const [expandedEntity, setExpandedEntity] = useState(null)
  const [editFields, setEditFields] = useState([])
  const [editError, setEditError] = useState('')
  const [entityToRemove, setEntityToRemove] = useState(null)
  const [exportMode, setExportMode] = useState('full-stack')
  const [exportingFull, setExportingFull] = useState(false)

  const fileInputRef = useRef(null)
  const { t } = useTranslation()

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  const formatDate = (isoString) => {
    try {
      return new Date(isoString).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    } catch {
      return isoString
    }
  }

  const hasOnlyBaseEntities = (project) => {
    if (!project || !project.entities) return true
    const baseNames = ['User', 'Auth']
    return project.entities.every((e) => baseNames.includes(e.entityName))
  }

  // --- List View Handlers ---
  const handleProjectClick = (project) => {
    setActiveProject(project.id)
    setSelectedProjectId(project.id)
    setView('detail')
  }

  // --- Create View Handlers ---
  const handleCreate = () => {
    setNameError('')
    setError('')

    if (!projectName || !projectName.trim()) {
      setNameError(t('projectManager.emptyNameError'))
      return
    }

    try {
      const result = createProject(projectName.trim())
      if (result && result.error) {
        setNameError(result.error)
        return
      }
      setSelectedProjectId(result.id)
      setProjectName('')
      setView('detail')
    } catch (err) {
      setError(t('projectManager.createError', { message: err.message }))
    }
  }

  const handleCancelCreate = () => {
    setProjectName('')
    setNameError('')
    setView('list')
  }

  // --- Detail View Handlers ---
  const handleBackToList = () => {
    setSelectedProjectId(null)
    setView('list')
  }

  const handleExportZip = async () => {
    setError('')
    try {
      await exportProjectAsZip(selectedProjectId)
    } catch (err) {
      setError(t('projectManager.exportZipError', { message: err.message }))
    }
  }

  const handleExportJson = () => {
    setError('')
    try {
      exportProjectAsJson(selectedProjectId)
    } catch (err) {
      setError(t('projectManager.exportJsonError', { message: err.message }))
    }
  }

  const handleDeleteClick = () => {
    setShowConfirmDelete(true)
  }

  const handleConfirmDelete = () => {
    deleteProject(selectedProjectId)
    setShowConfirmDelete(false)
    setSelectedProjectId(null)
    setView('list')
  }

  const handleCancelDelete = () => {
    setShowConfirmDelete(false)
  }

  const handleImport = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')

    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const text = evt.target.result
        const data = JSON.parse(text)
        if (!data.name) {
          setError(t('projectManager.invalidFileError'))
          return
        }
        const result = importProjectFromJson(data)
        if (result && result.error) {
          setError(result.error)
          return
        }
        if (result && result.id) {
          setSelectedProjectId(result.id)
          setView('detail')
        }
      } catch (err) {
        setError(t('projectManager.importError', { message: err.message }))
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleExportFullProject = async () => {
    const project = getSelectedProject()
    if (!project) return
    setError('')
    setExportingFull(true)
    try {
      await exportFullProject(project, exportMode)
    } catch (err) {
      setError(t('projectManager.exportFullProjectError', { message: err.message }))
    } finally {
      setExportingFull(false)
    }
  }

  const getSelectedProject = () => {
    return projects.find((p) => p.id === selectedProjectId) || null
  }

  // --- Render Views ---

  const renderListView = () => (
    <>
      <div className="project-manager-header">
        <div>
          <h1>{t('projectManager.title')}</h1>
          <p className="project-manager-subtitle">
            {t('projectManager.subtitle')}
          </p>
        </div>
        <div className="project-manager-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImport}
            style={{ display: 'none' }}
          />
          <button
            className="primary-btn"
            onClick={() => fileInputRef.current?.click()}
            style={{ marginRight: 8 }}
          >
            📥 {t('projectManager.importJson')}
          </button>
          <button className="primary-btn" onClick={() => setView('create')}>
            ➕ {t('projectManager.newProject')}
          </button>
        </div>
      </div>

      {error && (
        <div className="project-error">
          <span>❌</span>
          <span>{error}</span>
          <button onClick={() => setError('')}>✕</button>
        </div>
      )}

      <div className="project-list">
        {projects.length === 0 ? (
          <div className="project-list-empty">
            <div className="project-list-empty-icon">📁</div>
            <p>{t('projectManager.noProjectsYet')}</p>
            <p className="project-list-empty-hint">
              {t('projectManager.noProjectsHint')}
            </p>
            <button
              className="primary-btn"
              onClick={() => setView('create')}
              style={{ marginTop: 12 }}
            >
              {t('projectManager.createProject')}
            </button>
          </div>
        ) : (
          <div className="project-list-items">
            {projects.map((project) => (
              <div
                key={project.id}
                className={`project-card${project.id === activeProjectId ? ' active' : ''}`}
                onClick={() => handleProjectClick(project)}
              >
                <div className="project-card-header">
                  <span className="project-card-name">{project.name}</span>
                  {project.id === activeProjectId && (
                    <span className="project-card-badge">{t('projectManager.active')}</span>
                  )}
                </div>
                <div className="project-card-meta">
                  <span>📅 {formatDate(project.createdAt)}</span>
                  <span>📦 {project.entities?.length || 0} {t('projectManager.entities')}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )

  const renderCreateView = () => (
    <>
      <div className="project-manager-header">
        <div>
          <h1>{t('projectManager.newProjectTitle')}</h1>
          <p className="project-manager-subtitle">
            {t('projectManager.newProjectSubtitle')}
          </p>
        </div>
      </div>

      {error && (
        <div className="project-error">
          <span>❌</span>
          <span>{error}</span>
          <button onClick={() => setError('')}>✕</button>
        </div>
      )}

      <div className="project-create-form">
        <h2>{t('projectManager.createProjectForm')}</h2>
        <div className="project-form-group">
          <label htmlFor="project-name">{t('projectManager.projectNameLabel')}</label>
          <input
            id="project-name"
            type="text"
            className={`project-form-input${nameError ? ' error' : ''}`}
            placeholder={t('projectManager.projectNamePlaceholder')}
            value={projectName}
            onChange={(e) => {
              setProjectName(e.target.value)
              if (nameError) setNameError('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate()
            }}
          />
          {nameError && <div className="project-form-error">{nameError}</div>}
        </div>
        <div className="project-form-actions">
          <button className="project-create-btn" onClick={handleCreate}>
            {t('projectManager.create')}
          </button>
          <button className="project-cancel-btn" onClick={handleCancelCreate}>
            {t('projectManager.cancel')}
          </button>
        </div>
      </div>
    </>
  )

  const renderDetailView = () => {
    const project = getSelectedProject()
    if (!project) {
      return (
        <div className="project-list-empty">
          <p>{t('projectManager.projectNotFound')}</p>
          <button className="primary-btn" onClick={handleBackToList}>
            {t('projectManager.backToList')}
          </button>
        </div>
      )
    }

    return (
      <>
        <div className="project-manager-header">
          <div>
            <h1>{project.name}</h1>
            <p className="project-manager-subtitle">
              {t('projectManager.detailSubtitle')}
            </p>
          </div>
        </div>

        {error && (
          <div className="project-error">
            <span>❌</span>
            <span>{error}</span>
            <button onClick={() => setError('')}>✕</button>
          </div>
        )}

        <div className="project-detail">
          <div className="project-detail-header">
            <h2>{project.name}</h2>
            <button className="project-back-btn" onClick={handleBackToList}>
              {t('projectManager.back')}
            </button>
          </div>

          <div className="project-detail-meta">
            📅 {t('projectManager.created')}: {formatDate(project.createdAt)} · 📦{' '}
            {project.entities?.length || 0} {t('projectManager.entities')}
          </div>

          {hasOnlyBaseEntities(project) && (
            <div className="project-export-warning">
              ⚠️ {t('projectManager.baseEntitiesWarning')}
            </div>
          )}

          <div className="project-entity-list">
            <div className="project-entity-list-header">
              <h3>{t('projectManager.entitiesCount', { count: String(project.entities?.length || 0) })}</h3>
              <button
                className="primary-btn project-add-entity-btn"
                onClick={() => {
                  setShowAddEntity(true)
                  setNewEntityName('')
                  setNewEntityFields([{ name: '', type: 'String', required: false, validations: {} }])
                  setAddEntityError('')
                }}
              >
                ➕ {t('projectManager.addEntity')}
              </button>
            </div>

            {/* Add Entity Form */}
            {showAddEntity && (
              <div className="project-entity-form">
                <div className="project-form-group">
                  <label>{t('projectManager.entityName')}</label>
                  <input
                    type="text"
                    className={`project-form-input${addEntityError ? ' error' : ''}`}
                    placeholder="e.g. Product"
                    value={newEntityName}
                    onChange={(e) => {
                      setNewEntityName(e.target.value)
                      if (addEntityError) setAddEntityError('')
                    }}
                  />
                  {addEntityError && <div className="project-form-error">{addEntityError}</div>}
                </div>

                <div className="project-entity-fields-editor">
                  <label>Fields</label>
                  {newEntityFields.map((field, idx) => (
                    <div key={idx} className="project-inline-field-row">
                      <input
                        type="text"
                        placeholder="Field name"
                        value={field.name}
                        onChange={(e) => {
                          const updated = [...newEntityFields]
                          updated[idx] = { ...updated[idx], name: e.target.value }
                          setNewEntityFields(updated)
                        }}
                      />
                      <select
                        value={field.type}
                        onChange={(e) => {
                          const updated = [...newEntityFields]
                          updated[idx] = { ...updated[idx], type: e.target.value }
                          setNewEntityFields(updated)
                        }}
                      >
                        <option value="String">String</option>
                        <option value="Number">Number</option>
                        <option value="Boolean">Boolean</option>
                        <option value="Date">Date</option>
                        <option value="ObjectId">ObjectId</option>
                      </select>
                      <label className="project-inline-required">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) => {
                            const updated = [...newEntityFields]
                            updated[idx] = { ...updated[idx], required: e.target.checked }
                            setNewEntityFields(updated)
                          }}
                        />
                        Required
                      </label>
                      {newEntityFields.length > 1 && (
                        <button
                          className="project-inline-remove-btn"
                          onClick={() => setNewEntityFields(newEntityFields.filter((_, i) => i !== idx))}
                          title="Remove field"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    className="project-add-field-btn"
                    onClick={() => setNewEntityFields([...newEntityFields, { name: '', type: 'String', required: false, validations: {} }])}
                  >
                    + Add Field
                  </button>
                </div>

                <div className="project-form-actions">
                  <button
                    className="project-create-btn"
                    onClick={() => {
                      const trimmedName = newEntityName.trim()
                      if (!trimmedName) {
                        setAddEntityError(t('projectManager.emptyEntityName'))
                        return
                      }
                      const duplicate = project.entities?.some(
                        (e) => e.entityName.toLowerCase() === trimmedName.toLowerCase()
                      )
                      if (duplicate) {
                        setAddEntityError(t('projectManager.duplicateEntity'))
                        return
                      }
                      addEntityToProject({ entityName: trimmedName, fields: newEntityFields })
                      setShowAddEntity(false)
                      setNewEntityName('')
                      setNewEntityFields([{ name: '', type: 'String', required: false, validations: {} }])
                      setAddEntityError('')
                    }}
                  >
                    {t('projectManager.saveEntity')}
                  </button>
                  <button
                    className="project-cancel-btn"
                    onClick={() => {
                      setShowAddEntity(false)
                      setAddEntityError('')
                    }}
                  >
                    {t('projectManager.cancel')}
                  </button>
                </div>
              </div>
            )}

            {/* Entity List */}
            {project.entities && project.entities.length > 0 ? (
              project.entities.map((entity) => (
                <div key={entity.entityName} className="project-entity-item-wrapper">
                  <div
                    className={`project-entity-item${expandedEntity === entity.entityName ? ' expanded' : ''}`}
                    onClick={() => {
                      if (expandedEntity === entity.entityName) {
                        setExpandedEntity(null)
                        setEditFields([])
                        setEditError('')
                      } else {
                        setExpandedEntity(entity.entityName)
                        setEditFields(entity.fields ? entity.fields.map((f) => ({ ...f })) : [])
                        setEditError('')
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <span className="project-entity-item-name">
                      {expandedEntity === entity.entityName ? '▼' : '▶'} {entity.entityName}
                    </span>
                    <div className="project-entity-item-right">
                      <span className="project-entity-item-fields">
                        {entity.fields?.length || 0} {t('projectManager.fields')}
                      </span>
                      <button
                        className="project-entity-remove-btn"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEntityToRemove(entity.entityName)
                        }}
                        title="Remove entity"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  {/* Expanded Entity Edit */}
                  {expandedEntity === entity.entityName && (
                    <div className="project-entity-edit-panel">
                      {editError && <div className="project-form-error" style={{ marginBottom: 8 }}>{editError}</div>}
                      {editFields.map((field, idx) => (
                        <div key={idx} className="project-inline-field-row">
                          <input
                            type="text"
                            placeholder="Field name"
                            value={field.name}
                            onChange={(e) => {
                              const updated = [...editFields]
                              updated[idx] = { ...updated[idx], name: e.target.value }
                              setEditFields(updated)
                            }}
                          />
                          <select
                            value={field.type}
                            onChange={(e) => {
                              const updated = [...editFields]
                              updated[idx] = { ...updated[idx], type: e.target.value }
                              setEditFields(updated)
                            }}
                          >
                            <option value="String">String</option>
                            <option value="Number">Number</option>
                            <option value="Boolean">Boolean</option>
                            <option value="Date">Date</option>
                            <option value="ObjectId">ObjectId</option>
                          </select>
                          <label className="project-inline-required">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) => {
                                const updated = [...editFields]
                                updated[idx] = { ...updated[idx], required: e.target.checked }
                                setEditFields(updated)
                              }}
                            />
                            Required
                          </label>
                          <button
                            className="project-inline-remove-btn"
                            onClick={() => setEditFields(editFields.filter((_, i) => i !== idx))}
                            title="Remove field"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      <button
                        className="project-add-field-btn"
                        onClick={() => setEditFields([...editFields, { name: '', type: 'String', required: false, validations: {} }])}
                      >
                        + Add Field
                      </button>
                      <div className="project-form-actions" style={{ marginTop: 10 }}>
                        <button
                          className="project-create-btn"
                          onClick={() => {
                            // Validate fields
                            const hasEmptyName = editFields.some((f) => !f.name.trim())
                            if (hasEmptyName) {
                              setEditError(t('projectManager.emptyEntityName'))
                              return
                            }
                            const fieldNames = editFields.map((f) => f.name.trim().toLowerCase())
                            const hasDuplicate = fieldNames.some((n, i) => fieldNames.indexOf(n) !== i)
                            if (hasDuplicate) {
                              setEditError(t('projectManager.duplicateField'))
                              return
                            }
                            updateEntityInProject(entity.entityName, { entityName: entity.entityName, fields: editFields })
                            setExpandedEntity(null)
                            setEditFields([])
                            setEditError('')
                          }}
                        >
                          {t('common.save')}
                        </button>
                        <button
                          className="project-cancel-btn"
                          onClick={() => {
                            setExpandedEntity(null)
                            setEditFields([])
                            setEditError('')
                          }}
                        >
                          {t('projectManager.cancel')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="project-entity-empty">
                {t('projectManager.noEntities')}
              </div>
            )}
          </div>

          <div className="project-detail-actions">
            <div className="project-export-mode-section" style={{ marginBottom: 16, padding: '12px 16px', background: '#f8f9fa', borderRadius: 8, border: '1px solid #e0e0e0' }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: 8, fontSize: '0.9rem' }}>
                {t('projectManager.exportMode')}
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className={`project-export-mode-btn${exportMode === 'backend-only' ? ' active' : ''}`}
                  onClick={() => setExportMode('backend-only')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    border: exportMode === 'backend-only' ? '2px solid #4a90d9' : '1px solid #ccc',
                    borderRadius: 6,
                    background: exportMode === 'backend-only' ? '#e8f0fe' : '#fff',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{t('projectManager.backendOnly')}</div>
                  <div style={{ fontSize: '0.8rem', color: '#666', marginTop: 2 }}>{t('projectManager.backendOnlyDesc')}</div>
                </button>
                <button
                  className={`project-export-mode-btn${exportMode === 'full-stack' ? ' active' : ''}`}
                  onClick={() => setExportMode('full-stack')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    border: exportMode === 'full-stack' ? '2px solid #4a90d9' : '1px solid #ccc',
                    borderRadius: 6,
                    background: exportMode === 'full-stack' ? '#e8f0fe' : '#fff',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontWeight: 600 }}>{t('projectManager.fullStack')}</div>
                  <div style={{ fontSize: '0.8rem', color: '#666', marginTop: 2 }}>{t('projectManager.fullStackDesc')}</div>
                </button>
              </div>
              <button
                className="project-export-full-btn"
                onClick={handleExportFullProject}
                disabled={exportingFull}
                style={{
                  marginTop: 12,
                  width: '100%',
                  padding: '10px 16px',
                  background: exportingFull ? '#a0c4e8' : '#2e7d32',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 6,
                  fontWeight: 600,
                  fontSize: '0.95rem',
                  cursor: exportingFull ? 'not-allowed' : 'pointer',
                }}
              >
                {exportingFull ? t('projectManager.exportingFullProject') : `🚀 ${t('projectManager.exportFullProject')}`}
              </button>
            </div>

            <button className="project-export-btn" onClick={handleExportZip}>
              📦 {t('projectManager.exportZip')}
            </button>
            <button className="project-export-btn" onClick={handleExportJson}>
              📄 {t('projectManager.exportJson')}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              style={{ display: 'none' }}
            />
            <button
              className="project-export-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              📥 {t('projectManager.importJson')}
            </button>
            <button className="project-delete-btn" onClick={handleDeleteClick}>
              🗑️ {t('projectManager.delete')}
            </button>
          </div>
        </div>

        {showConfirmDelete && (
          <div className="project-confirm-overlay">
            <div className="project-confirm-dialog">
              <h3>{t('projectManager.deleteProjectTitle')}</h3>
              <p>
                {t('projectManager.deleteProjectConfirm', { name: project.name })}
              </p>
              <div className="project-confirm-actions">
                <button
                  className="project-confirm-cancel"
                  onClick={handleCancelDelete}
                >
                  {t('projectManager.cancel')}
                </button>
                <button
                  className="project-confirm-delete"
                  onClick={handleConfirmDelete}
                >
                  {t('projectManager.delete')}
                </button>
              </div>
            </div>
          </div>
        )}

        {entityToRemove && (
          <div className="project-confirm-overlay">
            <div className="project-confirm-dialog">
              <h3>{t('projectManager.removeEntity')}</h3>
              <p>
                {t('projectManager.confirmRemove', { name: entityToRemove })}
              </p>
              <div className="project-confirm-actions">
                <button
                  className="project-confirm-cancel"
                  onClick={() => setEntityToRemove(null)}
                >
                  {t('projectManager.cancel')}
                </button>
                <button
                  className="project-confirm-delete"
                  onClick={() => {
                    removeEntityFromProject(entityToRemove)
                    if (expandedEntity === entityToRemove) {
                      setExpandedEntity(null)
                      setEditFields([])
                    }
                    setEntityToRemove(null)
                  }}
                >
                  {t('projectManager.removeEntity')}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="page">
      {view === 'list' && renderListView()}
      {view === 'create' && renderCreateView()}
      {view === 'detail' && renderDetailView()}
    </div>
  )
}

export default ProjectManager
