import { useEffect, useState } from 'react'
import './Pages.css'
import './FrontendGenerator.css'
import useFrontendStore from '../stores/frontendStore'
import useAppsStore from '../stores/appsStore'
import EntitySelector from '../components/EntitySelector'
import CodePreviewPanel from '../components/CodePreviewPanel'
import { createZip, downloadBlob } from '../utils/zipExport'

function FrontendGenerator() {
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

  const [exporting, setExporting] = useState(false)
  const [showSavePrompt, setShowSavePrompt] = useState(false)
  const [saveAppName, setSaveAppName] = useState('')
  const [savedToApps, setSavedToApps] = useState(false)

  useEffect(() => {
    loadEntities()
  }, [loadEntities])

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
      <h1>Frontend Generator</h1>
      <p style={{ color: '#7f8c8d', marginBottom: 20 }}>
        Generate a complete React/Vite frontend project from your entity schemas.
      </p>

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
            {generating ? '⏳ Generating...' : '🚀 Generate Frontend'}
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
