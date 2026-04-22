import { useState, useEffect } from 'react'
import useEntityStore from '../stores/entityStore'
import useAppsStore from '../stores/appsStore'
import useProjectStore from '../stores/projectStore'
import { useTranslation } from '../i18n/useTranslation'
import adminApi from '../services/adminApi'
import SchemaForm from '../components/SchemaForm'
import CodePreview from '../components/CodePreview'
import './Pages.css'

function EntityGenerator() {
  const { t } = useTranslation()
  const {
    preview,
    generating,
    generatePreview,
    confirmGeneration,
    loadEntities,
  } = useEntityStore()

  const saveApp = useAppsStore((s) => s.saveApp)
  const activeProjectId = useProjectStore((s) => s.activeProjectId)
  const addEntityToProject = useProjectStore((s) => s.addEntityToProject)

  const [message, setMessage] = useState(null)
  const [showConflictDialog, setShowConflictDialog] = useState(false)
  const [conflicts, setConflicts] = useState([])
  const [showSavePrompt, setShowSavePrompt] = useState(false)
  const [saveAppName, setSaveAppName] = useState('')
  const [savedToApps, setSavedToApps] = useState(false)

  useEffect(() => {
    loadEntities()
  }, [loadEntities])

  const handlePreview = () => {
    setMessage(null)
    generatePreview()
  }

  const handleGenerate = async () => {
    setMessage(null)
    setShowSavePrompt(false)
    setSavedToApps(false)
    try {
      const result = await confirmGeneration()
      setMessage({ type: 'success', text: 'Entity generated successfully!' })
      loadEntities()
      const { schema } = useEntityStore.getState()
      if (activeProjectId) {
        addEntityToProject(schema)
      }
      setSaveAppName(schema.entityName || '')
      setShowSavePrompt(true)
    } catch (error) {
      const status = error?.response?.status || error?.status
      const data = error?.response?.data || error

      if (status === 409) {
        const conflictPaths = data?.details?.conflicts || data?.conflicts || []
        setConflicts(conflictPaths)
        setShowConflictDialog(true)
      } else {
        const errorMsg = data?.message || error?.message || 'Generation failed'
        setMessage({ type: 'error', text: errorMsg })
      }
    }
  }

  const handleForceGenerate = async () => {
    setShowConflictDialog(false)
    setConflicts([])
    setMessage(null)
    setShowSavePrompt(false)
    setSavedToApps(false)
    try {
      const { schema } = useEntityStore.getState()
      const res = await adminApi.post(
        '/api/admin/generate-entity',
        { ...schema, force: true }
      )
      useEntityStore.setState({ generating: false, preview: null })
      setMessage({ type: 'success', text: 'Entity generated successfully (files overwritten).' })
      loadEntities()
      if (activeProjectId) {
        addEntityToProject(schema)
      }
      setSaveAppName(schema.entityName || '')
      setShowSavePrompt(true)
    } catch (error) {
      const errorMsg = error?.response?.data?.message || error?.message || 'Generation failed'
      setMessage({ type: 'error', text: errorMsg })
    }
  }

  const handleSaveToApps = () => {
    if (!saveAppName.trim()) return
    const { schema } = useEntityStore.getState()
    saveApp({
      name: saveAppName.trim(),
      entities: [{ entityName: schema.entityName, fields: schema.fields }],
    })
    setShowSavePrompt(false)
    setSavedToApps(true)
  }

  return (
    <div className="page">
      <h1>{t('entityGenerator.title')}</h1>
      <p className="page-subtitle">
        {t('entityGenerator.subtitle')}
      </p>

      {message && (
        <div className={`entity-message ${message.type}`}>
          {message.type === 'success' ? '✅' : '❌'} {message.text}
          {showSavePrompt && (
            <div className="save-to-apps-prompt">
              <label>Save to Apps?</label>
              <input
                type="text"
                placeholder="App name"
                value={saveAppName}
                onChange={(e) => setSaveAppName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveToApps()}
              />
              <button className="save-to-apps-btn" onClick={handleSaveToApps} disabled={!saveAppName.trim()}>
                Save
              </button>
              <button className="save-to-apps-dismiss" onClick={() => setShowSavePrompt(false)} title="Dismiss">
                ✕
              </button>
            </div>
          )}
          {savedToApps && <div className="save-to-apps-saved">✅ Saved to Apps</div>}
        </div>
      )}

      <SchemaForm onPreview={handlePreview} onGenerate={handleGenerate} />

      {preview && <CodePreview preview={preview} />}

      {showConflictDialog && (
        <div className="conflict-overlay" onClick={() => setShowConflictDialog(false)}>
          <div className="conflict-dialog" onClick={(e) => e.stopPropagation()}>
            <h3>⚠️ Files Already Exist</h3>
            <p>The following files will be overwritten:</p>
            <ul className="conflict-list">
              {conflicts.map((path) => (
                <li key={path}>{path}</li>
              ))}
            </ul>
            <div className="conflict-actions">
              <button
                className="conflict-cancel-btn"
                onClick={() => setShowConflictDialog(false)}
              >
                Cancel
              </button>
              <button
                className="conflict-overwrite-btn"
                onClick={handleForceGenerate}
              >
                Overwrite Files
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EntityGenerator
