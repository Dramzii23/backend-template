import { useState, useEffect } from 'react'
import './Pages.css'
import ConnectionForm from '../components/ConnectionForm'
import CodePreviewPanel from '../components/CodePreviewPanel'
import {
  generateReactCode,
  generateVueCode,
  generateAngularCode,
  generateSvelteCode,
  generateVanillaCode,
} from '../generators/clientCode'
import useApiStore from '../stores/apiStore'
import useConnectionStore from '../stores/connectionStore'
import useAppsStore from '../stores/appsStore'
import { createZip, downloadBlob } from '../utils/zipExport'

const generators = {
  react: generateReactCode,
  vue: generateVueCode,
  angular: generateAngularCode,
  svelte: generateSvelteCode,
  vanilla: generateVanillaCode,
}

function ConnectionManager() {
  const routes = useApiStore((s) => s.routes)
  const loadRoutes = useApiStore((s) => s.loadRoutes)
  const createConnection = useConnectionStore((s) => s.createConnection)
  const saveApp = useAppsStore((s) => s.saveApp)

  const [generatedFiles, setGeneratedFiles] = useState(null)
  const [currentConfig, setCurrentConfig] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [showSavePrompt, setShowSavePrompt] = useState(false)
  const [saveAppName, setSaveAppName] = useState('')
  const [savedToApps, setSavedToApps] = useState(false)

  useEffect(() => {
    if (routes.length === 0) loadRoutes()
  }, [])

  const handleGenerate = (config) => {
    setGenerating(true)
    setShowSavePrompt(false)
    setSavedToApps(false)
    try {
      createConnection(config)
      const gen = generators[config.framework] || generators.react
      const files = gen(config, routes)
      setGeneratedFiles(files)
      setCurrentConfig(config)
      setSaveAppName(config.projectName || '')
      setShowSavePrompt(true)
    } finally {
      setGenerating(false)
    }
  }

  const handleSaveToApps = () => {
    if (!saveAppName.trim() || !currentConfig) return
    saveApp({
      name: saveAppName.trim(),
      connections: [{
        projectName: currentConfig.projectName,
        framework: currentConfig.framework,
        backendUrl: currentConfig.backendUrl,
      }],
    })
    setShowSavePrompt(false)
    setSavedToApps(true)
  }

  const handleDownload = async () => {
    if (!generatedFiles || !currentConfig) return
    setDownloading(true)
    try {
      const blob = await createZip(generatedFiles)
      downloadBlob(blob, `${currentConfig.projectName || 'client-code'}.zip`)
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="page">
      <h1>Gestor de Conexiones</h1>
      <p style={{ color: '#7f8c8d', marginBottom: 20 }}>
        Conecta tus frontends al backend generando código cliente listo para usar.
      </p>

      {showSavePrompt && (
        <div className="entity-message success">
          ✅ Code generated!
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

      <div className="connection-manager-layout">
        <ConnectionForm onGenerate={handleGenerate} loading={generating} />
        <CodePreviewPanel
          files={generatedFiles}
          onDownload={generatedFiles ? handleDownload : null}
          downloading={downloading}
        />
      </div>
    </div>
  )
}

export default ConnectionManager
