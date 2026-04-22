import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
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
import { useTranslation } from '../i18n/useTranslation'
import { createZip, downloadBlob } from '../utils/zipExport'

const generators = {
  react: generateReactCode,
  vue: generateVueCode,
  angular: generateAngularCode,
  svelte: generateSvelteCode,
  vanilla: generateVanillaCode,
}

function ConnectionManager() {
  const { t } = useTranslation()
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
  const [infoCollapsed, setInfoCollapsed] = useState(false)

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
      setInfoCollapsed(true)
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

  const hasGenerated = generatedFiles !== null

  return (
    <div className="page">
      <h1>{t('connectionManager.title')}</h1>
      <p style={{ color: '#7f8c8d', marginBottom: 20 }}>
        {t('connectionManager.subtitle')}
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
          <span>{infoCollapsed ? '▶' : '▼'} {t('connectionManager.infoTitle')}</span>
          <span style={{ fontSize: 12, color: '#95a5a6', fontWeight: 400 }}>
            {infoCollapsed ? t('connectionManager.show') : t('connectionManager.hide')}
          </span>
        </button>

        {!infoCollapsed && (
          <div style={{ padding: '0 16px 16px' }}>
            <p style={{ color: '#555', fontSize: 14, margin: '0 0 12px', lineHeight: 1.5 }}>
              {t('connectionManager.infoDescription')}
            </p>

            <div style={{
              background: '#eaf6ff',
              border: '1px solid #b8daff',
              borderRadius: 6,
              padding: '10px 14px',
              marginBottom: 12,
              fontSize: 13,
              color: '#2c3e50',
              lineHeight: 1.5,
            }}>
              <strong>{t('connectionManager.infoDifference')}</strong>
            </div>

            <div style={{ fontSize: 13, color: '#555', marginBottom: 12 }}>
              <strong>{t('connectionManager.workflowTitle')}</strong>
              <ol style={{ margin: '6px 0 0', paddingLeft: 20, lineHeight: 1.8 }}>
                <li>{t('connectionManager.workflowStep1')}</li>
                <li>{t('connectionManager.workflowStep2')}</li>
                <li>{t('connectionManager.workflowStep3')}</li>
              </ol>
            </div>

            <Link
              to="/frontend"
              style={{
                display: 'inline-block',
                fontSize: 13,
                color: '#3498db',
                textDecoration: 'none',
                fontWeight: 500,
              }}
            >
              {t('connectionManager.crossLink')}
            </Link>
          </div>
        )}
      </div>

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

      {hasGenerated && !showSavePrompt && (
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
          📋 {t('connectionManager.nextSteps')}
        </div>
      )}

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
