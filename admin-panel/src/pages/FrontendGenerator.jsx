import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Pages.css'
import './FrontendGenerator.css'
import useFrontendStore from '../stores/frontendStore'
import useAppsStore from '../stores/appsStore'
import useProjectStore from '../stores/projectStore'
import { useTranslation } from '../i18n/useTranslation'
import EntitySelector from '../components/EntitySelector'
import CodePreviewPanel from '../components/CodePreviewPanel'
import { createZip, downloadBlob } from '../utils/zipExport'

function FrontendGenerator() {
  const { t } = useTranslation()
  const entities = useFrontendStore((s) => s.entities)
  const selectedEntities = useFrontendStore((s) => s.selectedEntities)
  const generatedFiles = useFrontendStore((s) => s.generatedFiles)
  const generating = useFrontendStore((s) => s.generating)
  const loading = useFrontendStore((s) => s.loading)
  const error = useFrontendStore((s) => s.error)
  const loadEntities = useFrontendStore((s) => s.loadEntities)
  const toggleEntity = useFrontendStore((s) => s.toggleEntity)
  const generate = useFrontendStore((s) => s.generate)

  const saveApp = useAppsStore((s) => s.saveApp)

  const getActiveProject = useProjectStore((s) => s.getActiveProject)
  const activeProject = getActiveProject()

  const [exporting, setExporting] = useState(false)
  const [showSavePrompt, setShowSavePrompt] = useState(false)
  const [saveAppName, setSaveAppName] = useState('')
  const [savedToApps, setSavedToApps] = useState(false)

  useEffect(() => {
    if (activeProject) {
      // Use project entities instead of fetching from backend API
      const projectEntities = activeProject.entities || []
      useFrontendStore.setState({
        entities: projectEntities
          .filter((e) => e.entityName !== 'Auth')
          .map((e) => ({
            name: e.entityName,
            fields: e.fields || [],
            fieldCount: e.fields?.length || 0,
          })),
        loading: false,
      })
    } else {
      // No active project — load from backend API as usual
      loadEntities()
    }
  }, [activeProject?.id, loadEntities])

  const handleGenerate = () => {
    generate()
  }

  const handleDownload = async () => {
    if (!generatedFiles) return
    setExporting(true)
    setShowSavePrompt(false)
    setSavedToApps(false)
    try {
      const blob = await createZip(generatedFiles)
      downloadBlob(blob, 'frontend-project.zip')
      setSaveAppName('frontend-app')
      setShowSavePrompt(true)
    } finally {
      setExporting(false)
    }
  }

  const handleSaveToApps = () => {
    if (!saveAppName.trim()) return
    const entitySchemas = selectedEntities.map((name) => {
      const entity = entities.find((e) => e.name === name)
      return { entityName: name, fields: entity?.fields || [] }
    })
    saveApp({
      name: saveAppName.trim(),
      entities: entitySchemas,
      frontendConfig: {
        backendUrl: localStorage.getItem('backendUrl') || 'http://localhost:3000',
        generatedAt: new Date().toISOString(),
        entityCount: selectedEntities.length,
        fileCount: generatedFiles ? Object.keys(generatedFiles).length : 0,
      },
    })
    setShowSavePrompt(false)
    setSavedToApps(true)
  }

  return (
    <div className="page">
      <h1>{t('frontendGenerator.title')}</h1>
      <p style={{ color: '#7f8c8d', marginBottom: 20 }}>
        {t('frontendGenerator.subtitle')}
      </p>

      <div style={{
        background: '#eaf6ff',
        border: '1px solid #b8daff',
        borderRadius: 6,
        padding: '10px 14px',
        marginBottom: 16,
        fontSize: 13,
        color: '#2c3e50',
        lineHeight: 1.5,
      }}>
        <span>ℹ️ {t('frontendGenerator.infoNote')}</span>
        <br />
        <Link
          to="/connections"
          style={{
            color: '#3498db',
            textDecoration: 'none',
            fontWeight: 500,
            marginTop: 4,
            display: 'inline-block',
          }}
        >
          {t('frontendGenerator.crossLink')}
        </Link>
      </div>

      {activeProject && (
        <div className="entity-message" style={{ marginBottom: 16 }}>
          📁 {t('frontendGenerator.usingProjectEntities', { name: activeProject.name })}
          {activeProject.entities && activeProject.entities.length > 0 && (
            <span style={{ marginLeft: 8, color: '#7f8c8d' }}>
              ({activeProject.entities.length} {activeProject.entities.length === 1 ? t('projectManager.entities').replace(/s$/, '') : t('projectManager.entities')})
            </span>
          )}
        </div>
      )}

      {error && <div className="entity-message error">❌ {error}</div>}

      {showSavePrompt && (
        <div className="entity-message success">
          ✅ Frontend project exported!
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
        </div>
      )}
      {savedToApps && <div className="save-to-apps-saved">✅ Saved to Apps</div>}

      {showSavePrompt && (
        <div style={{
          background: '#eafaf1',
          border: '1px solid #27ae60',
          borderRadius: 6,
          padding: '10px 14px',
          marginBottom: 16,
          fontSize: 13,
          color: '#27ae60',
          fontWeight: 500,
        }}>
          📋 {t('frontendGenerator.nextSteps')}
        </div>
      )}

      <div className="frontend-generator-layout">
        <div className="frontend-generator-left">
          <EntitySelector
            entities={entities}
            selectedEntities={selectedEntities}
            onToggle={toggleEntity}
            loading={loading}
            error={error}
          />
          <button
            className="primary-btn frontend-generate-btn"
            onClick={handleGenerate}
            disabled={selectedEntities.length === 0 || generating}
          >
            {generating ? `⏳ ${t('frontendGenerator.generating')}` : `🚀 ${t('frontendGenerator.generateButton')}`}
          </button>
        </div>

        <div className="frontend-generator-right">
          <CodePreviewPanel
            files={generatedFiles}
            onDownload={generatedFiles ? handleDownload : null}
            downloading={exporting}
          />
        </div>
      </div>
    </div>
  )
}

export default FrontendGenerator
