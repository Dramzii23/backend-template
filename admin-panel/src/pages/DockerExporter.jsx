import { useState } from 'react'
import './Pages.css'
import DockerModeSelector from '../components/DockerModeSelector'
import DockerPreview from '../components/DockerPreview'
import useDockerStore from '../stores/dockerStore'
import useAppsStore from '../stores/appsStore'
import useProjectStore from '../stores/projectStore'
import { useTranslation } from '../i18n/useTranslation'
import { generateBackendOnly, generateFullStack } from '../generators/dockerConfig'
import { createZip, downloadBlob } from '../utils/zipExport'

function DockerExporter() {
  const { t } = useTranslation()
  const mode = useDockerStore((s) => s.mode)
  const frontendConfig = useDockerStore((s) => s.frontendConfig)
  const preview = useDockerStore((s) => s.preview)
  const setMode = useDockerStore((s) => s.setMode)
  const setFrontendConfig = useDockerStore((s) => s.setFrontendConfig)

  const getActiveProject = useProjectStore((s) => s.getActiveProject)
  const activeProject = getActiveProject()

  const [generating, setGenerating] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [showSavePrompt, setShowSavePrompt] = useState(false)
  const [saveAppName, setSaveAppName] = useState('')
  const [savedToApps, setSavedToApps] = useState(false)
  const [infoCollapsed, setInfoCollapsed] = useState(false)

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
      <h1>{t('dockerExporter.title')}</h1>
      <p style={{ color: '#7f8c8d', marginBottom: 20 }}>
        {t('dockerExporter.subtitle')}
      </p>

      <div style={{
        background: '#f8f9fa',
        border: '1px solid #e0e0e0',
        borderRadius: 8,
        marginBottom: 20,
        overflow: 'hidden',
      }}>
        <button
          onClick={() => setInfoCollapsed(!infoCollapsed)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            fontSize: 15,
            fontWeight: 600,
            color: '#2c3e50',
            textAlign: 'left',
          }}
        >
          <span>{infoCollapsed ? '▶' : '▼'} {t('dockerExporter.infoTitle')}</span>
          <span style={{ fontSize: 12, color: '#95a5a6', fontWeight: 400 }}>
            {infoCollapsed ? t('connectionManager.show') : t('connectionManager.hide')}
          </span>
        </button>

        {!infoCollapsed && (
          <div style={{ padding: '0 16px 16px' }}>
            <p style={{ color: '#555', fontSize: 14, margin: '0 0 12px', lineHeight: 1.5 }}>
              {t('dockerExporter.infoDescription')}
            </p>

            <div style={{ fontSize: 13, color: '#555', marginBottom: 12 }}>
              <strong>{t('dockerExporter.modesTitle')}</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 20, lineHeight: 1.8 }}>
                <li><strong>Backend Only:</strong> {t('dockerExporter.modeBackendDesc')}</li>
                <li><strong>Full-Stack:</strong> {t('dockerExporter.modeFullStackDesc')}</li>
              </ul>
            </div>

            <div style={{ fontSize: 13, color: '#555', marginBottom: 12 }}>
              <strong>{t('dockerExporter.fieldsTitle')}</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 20, lineHeight: 1.8 }}>
                <li><strong>Framework:</strong> {t('dockerExporter.fieldFrameworkDesc')}</li>
                <li><strong>Project Directory:</strong> {t('dockerExporter.fieldProjectDirDesc')}</li>
                <li><strong>Build Command:</strong> {t('dockerExporter.fieldBuildCmdDesc')}</li>
              </ul>
            </div>

            <div style={{
              background: '#eaf6ff',
              border: '1px solid #b8daff',
              borderRadius: 6,
              padding: '10px 14px',
              fontSize: 13,
              color: '#2c3e50',
              lineHeight: 1.5,
            }}>
              {t('dockerExporter.outputNote')}
            </div>
          </div>
        )}
      </div>

      {activeProject && (
        <div className="entity-message" style={{ marginBottom: 16 }}>
          📁 {t('dockerExporter.usingProjectEntities', { name: activeProject.name })}
          {activeProject.entities && activeProject.entities.length > 0 && (
            <span style={{ marginLeft: 8, color: '#7f8c8d' }}>
              ({activeProject.entities.length} {activeProject.entities.length === 1 ? t('projectManager.entities').replace(/s$/, '') : t('projectManager.entities')})
            </span>
          )}
        </div>
      )}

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
