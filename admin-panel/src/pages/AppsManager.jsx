import { useEffect, useRef, useState } from 'react'
import './Pages.css'
import './AppsManager.css'
import AppList from '../components/AppList'
import AppDetail from '../components/AppDetail'
import useAppsStore from '../stores/appsStore'
import { useTranslation } from '../i18n/useTranslation'

function AppsManager() {
  const { t } = useTranslation()
  const apps = useAppsStore((s) => s.apps)
  const selectedApp = useAppsStore((s) => s.selectedApp)
  const loadApps = useAppsStore((s) => s.loadApps)
  const deleteApp = useAppsStore((s) => s.deleteApp)
  const exportApp = useAppsStore((s) => s.exportApp)
  const importApp = useAppsStore((s) => s.importApp)
  const selectApp = useAppsStore((s) => s.selectApp)

  const fileInputRef = useRef(null)
  const [importError, setImportError] = useState('')

  useEffect(() => {
    loadApps()
  }, [loadApps])

  const handleImport = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportError('')

    const reader = new FileReader()
    reader.onload = (evt) => {
      try {
        const text = evt.target.result
        const data = JSON.parse(text)
        if (!data.name) {
          setImportError('Invalid app file: missing "name" field.')
          return
        }
        importApp(data)
      } catch (err) {
        setImportError(`Import failed: ${err.message}`)
      }
    }
    reader.readAsText(file)

    // Reset file input so the same file can be re-imported
    e.target.value = ''
  }

  return (
    <div className="page">
      <div className="apps-manager-header">
        <div>
          <h1>{t('appsManager.title')}</h1>
          <p className="apps-manager-subtitle">
            {t('appsManager.subtitle')}
          </p>
        </div>
        <div className="apps-manager-actions">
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
          >
            📥 {t('appsManager.importApp')}
          </button>
        </div>
      </div>

      {importError && (
        <div className="apps-manager-error">
          <span>❌</span>
          <span>{importError}</span>
          <button onClick={() => setImportError('')}>✕</button>
        </div>
      )}

      {apps.length === 0 ? (
        <AppList
          apps={apps}
          selectedAppId={null}
          onSelect={() => {}}
          onDelete={() => {}}
          onExport={() => {}}
        />
      ) : (
        <div className="apps-manager-layout">
          <AppList
            apps={apps}
            selectedAppId={selectedApp?.id || null}
            onSelect={selectApp}
            onDelete={deleteApp}
            onExport={exportApp}
          />
          <AppDetail app={selectedApp} />
        </div>
      )}
    </div>
  )
}

export default AppsManager
