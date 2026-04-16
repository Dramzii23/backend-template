import { useState } from 'react'
import './Pages.css'
import DockerModeSelector from '../components/DockerModeSelector'
import DockerPreview from '../components/DockerPreview'
import useDockerStore from '../stores/dockerStore'
import useAppsStore from '../stores/appsStore'
import { generateBackendOnly, generateFullStack } from '../generators/dockerConfig'
import { createZip, downloadBlob } from '../utils/zipExport'

function DockerExporter() {
  const mode = useDockerStore((s) => s.mode)
  const frontendConfig = useDockerStore((s) => s.frontendConfig)
  const preview = useDockerStore((s) => s.preview)
  const setMode = useDockerStore((s) => s.setMode)
  const setFrontendConfig = useDockerStore((s) => s.setFrontendConfig)

  const [generating, setGenerating] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [showSavePrompt, setShowSavePrompt] = useState(false)
  const [saveAppName, setSaveAppName] = useState('')
  const [savedToApps, setSavedToApps] = useState(false)

  const saveApp = useAppsStore((s) => s.saveApp)

  const handleModeChange = (newMode) => {
    setMode(newMode)
  }

  const handleFrontendConfigChange = (partial) => {
    setFrontendConfig(partial)
  }

  const handleGenerate = () => {
    setGenerating(true)
    try {
      let files
      if (mode === 'full-stack' && frontendConfig) {
        files = generateFullStack({}, frontendConfig)
      } else {
        files = generateBackendOnly({})
      }
      useDockerStore.setState({ preview: files })
    } finally {
      setGenerating(false)
    }
  }

  const handleExport = async () => {
    if (!preview) return
    setExporting(true)
    setShowSavePrompt(false)
    setSavedToApps(false)
    try {
      const blob = await createZip(preview)
      downloadBlob(blob, 'docker-config.zip')
      setSaveAppName(`docker-${mode}`)
      setShowSavePrompt(true)
    } finally {
      setExporting(false)
    }
  }

  const handleSaveToApps = () => {
    if (!saveAppName.trim()) return
    saveApp({
      name: saveAppName.trim(),
      dockerConfig: {
        mode,
        frontendFramework: frontendConfig?.framework || null,
      },
    })
    setShowSavePrompt(false)
    setSavedToApps(true)
  }

  return (
    <div className="page">
      <h1>Docker Exporter</h1>
      <p style={{ color: '#7f8c8d', marginBottom: 20 }}>
        Generate Docker configuration files for deploying your backend standalone or with a frontend.
      </p>

      {showSavePrompt && (
        <div className="entity-message success">
          ✅ Docker config exported!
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

      <div className="docker-exporter-layout">
        <DockerModeSelector
          mode={mode}
          frontendConfig={frontendConfig}
          onModeChange={handleModeChange}
          onFrontendConfigChange={handleFrontendConfigChange}
          onGenerate={handleGenerate}
          generating={generating}
        />
        <DockerPreview
          files={preview}
          onExport={preview ? handleExport : null}
          exporting={exporting}
        />
      </div>
    </div>
  )
}

export default DockerExporter
