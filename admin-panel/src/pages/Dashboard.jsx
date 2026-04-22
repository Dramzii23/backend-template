import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useHealthStore from '../stores/healthStore'
import useProjectStore from '../stores/projectStore'
import { useTranslation } from '../i18n/useTranslation'
import DocumentationSection from '../components/DocumentationSection'
import './Dashboard.css'

function Dashboard() {
  const navigate = useNavigate()
  const {
    status,
    uptime,
    mongoStatus,
    serverTime,
    backendUrl,
    entityCount,
    endpointCount,
    appCount,
    checkHealth,
    setBackendUrl,
    startPolling,
    stopPolling,
  } = useHealthStore()

  const getActiveProject = useProjectStore((s) => s.getActiveProject)
  const activeProject = getActiveProject()

  const [urlInput, setUrlInput] = useState(backendUrl)

  useEffect(() => {
    checkHealth()
    startPolling()
    return () => stopPolling()
  }, [checkHealth, startPolling, stopPolling])

  const handleUrlSave = () => {
    setBackendUrl(urlInput)
    checkHealth()
  }

  const formatUptime = (seconds) => {
    if (seconds == null) return '—'
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    return `${h}h ${m}m ${s}s`
  }

  const formatTimestamp = (ts) => {
    if (!ts) return '—'
    try {
      return new Date(ts).toLocaleString()
    } catch {
      return ts
    }
  }

  const isOnline = status === 'online'
  const isChecking = status === 'checking'
  const { t } = useTranslation()

  return (
    <div className="dashboard">
      <h1>{t('dashboard.title')}</h1>

      {/* Connection Status */}
      <div className={`connection-banner ${isOnline ? 'online' : 'offline'}`}>
        <div className="connection-info">
          <span className={`status-dot ${isOnline ? 'online' : isChecking ? 'checking' : 'offline'}`} />
          <span className="status-text">
            {isChecking ? t('dashboard.checking') : isOnline ? t('navbar.online') : t('navbar.offline')}
          </span>
          {isOnline && serverTime && (
            <span className="server-time">Server: {formatTimestamp(serverTime)}</span>
          )}
        </div>
        {!isOnline && !isChecking && (
          <button className="retry-btn" onClick={checkHealth}>{t('dashboard.retry')}</button>
        )}
      </div>

      {/* Welcome / Active Project Section */}
      {!activeProject ? (
        <div style={{
          background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
          border: '1px solid #2a2a4a',
          borderRadius: '12px',
          padding: '24px',
          marginBottom: '20px',
        }}>
          <h2 style={{ margin: '0 0 8px 0', fontSize: '1.3rem', color: '#e0e0e0' }}>
            👋 {t('dashboard.welcome')}
          </h2>
          <p style={{ margin: '0 0 12px 0', color: '#aaa', fontSize: '0.95rem', lineHeight: '1.5' }}>
            {t('dashboard.welcomeDescription')}
          </p>
          <p style={{ margin: '0 0 16px 0', color: '#888', fontSize: '0.9rem' }}>
            {t('dashboard.welcomeHint')}
          </p>
          <button
            onClick={() => navigate('/projects')}
            style={{
              background: '#4a6cf7',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 20px',
              fontSize: '0.95rem',
              cursor: 'pointer',
            }}
          >
            📁 {t('dashboard.createProject')}
          </button>
        </div>
      ) : (
        <div style={{
          background: 'linear-gradient(135deg, #0d1b3e 0%, #162447 100%)',
          border: '2px solid #4a6cf7',
          borderRadius: '12px',
          padding: '20px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}>
          <div style={{
            background: '#4a6cf7',
            borderRadius: '10px',
            width: '48px',
            height: '48px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.4rem',
            flexShrink: 0,
          }}>
            📂
          </div>
          <div>
            <h3 style={{ margin: '0 0 4px 0', color: '#e0e0e0', fontSize: '1.1rem' }}>
              {activeProject.name}
            </h3>
            <p style={{ margin: 0, color: '#888', fontSize: '0.85rem' }}>
              {t('dashboard.activeProjectEntities', { count: String(activeProject.entities?.length || 0) })}
            </p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <h3>{t('dashboard.statStatus')}</h3>
            <p className="stat-value">{isChecking ? '...' : isOnline ? t('dashboard.statStatusOnline') : t('dashboard.statStatusOffline')}</p>
            <p className="stat-label">{t('dashboard.statStatusLabel', { status: isOnline ? t('dashboard.statStatusOnline').toLowerCase() : t('dashboard.statStatusOffline').toLowerCase() })}</p>
            <p style={{ margin: '4px 0 0 0', color: '#666', fontSize: '0.75rem' }}>{t('dashboard.statStatusDesc')}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⏱️</div>
          <div className="stat-content">
            <h3>{t('dashboard.statUptime')}</h3>
            <p className="stat-value">{formatUptime(uptime)}</p>
            <p className="stat-label">{t('dashboard.statUptimeLabel')}</p>
            <p style={{ margin: '4px 0 0 0', color: '#666', fontSize: '0.75rem' }}>{t('dashboard.statUptimeDesc')}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🍃</div>
          <div className="stat-content">
            <h3>{t('dashboard.statMongo')}</h3>
            <p className="stat-value">{mongoStatus || '—'}</p>
            <p className="stat-label">{t('dashboard.statMongoLabel')}</p>
            <p style={{ margin: '4px 0 0 0', color: '#666', fontSize: '0.75rem' }}>{t('dashboard.statMongoDesc')}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⚙️</div>
          <div className="stat-content">
            <h3>{t('dashboard.statEntities')}</h3>
            <p className="stat-value">{entityCount}</p>
            <p className="stat-label">{t('dashboard.statEntitiesLabel')}</p>
            <p style={{ margin: '4px 0 0 0', color: '#666', fontSize: '0.75rem' }}>{t('dashboard.statEntitiesDesc')}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📡</div>
          <div className="stat-content">
            <h3>{t('dashboard.statEndpoints')}</h3>
            <p className="stat-value">{endpointCount}</p>
            <p className="stat-label">{t('dashboard.statEndpointsLabel')}</p>
            <p style={{ margin: '4px 0 0 0', color: '#666', fontSize: '0.75rem' }}>{t('dashboard.statEndpointsDesc')}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-content">
            <h3>{t('dashboard.statApps')}</h3>
            <p className="stat-value">{appCount}</p>
            <p className="stat-label">{t('dashboard.statAppsLabel')}</p>
            <p style={{ margin: '4px 0 0 0', color: '#666', fontSize: '0.75rem' }}>{t('dashboard.statAppsDesc')}</p>
          </div>
        </div>
      </div>

      {/* Backend URL Settings */}
      <div className="settings-section">
        <h2>{t('dashboard.backendUrl')}</h2>
        <div className="url-input-group">
          <input
            type="text"
            className="url-input"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="http://localhost:3000"
          />
          <button className="save-url-btn" onClick={handleUrlSave}>
            {t('dashboard.saveReconnect')}
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="welcome-section">
        <h2>{t('dashboard.quickActions')}</h2>
        <div className="actions-grid">
          <button className="action-btn" onClick={() => navigate('/connections')}>
            <span>➕</span>
            <span>{t('dashboard.actionNewConnection')}</span>
            <span style={{ fontSize: '0.75rem', color: '#888', marginTop: '4px' }}>{t('dashboard.actionNewConnectionDesc')}</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/generator')}>
            <span>⚙️</span>
            <span>{t('dashboard.actionGenerateEntity')}</span>
            <span style={{ fontSize: '0.75rem', color: '#888', marginTop: '4px' }}>{t('dashboard.actionGenerateEntityDesc')}</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/api')}>
            <span>📡</span>
            <span>{t('dashboard.actionExploreApi')}</span>
            <span style={{ fontSize: '0.75rem', color: '#888', marginTop: '4px' }}>{t('dashboard.actionExploreApiDesc')}</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/docker')}>
            <span>🐳</span>
            <span>{t('dashboard.actionDockerExport')}</span>
            <span style={{ fontSize: '0.75rem', color: '#888', marginTop: '4px' }}>{t('dashboard.actionDockerExportDesc')}</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/apps')}>
            <span>📦</span>
            <span>{t('dashboard.actionManageApps')}</span>
            <span style={{ fontSize: '0.75rem', color: '#888', marginTop: '4px' }}>{t('dashboard.actionManageAppsDesc')}</span>
          </button>
        </div>
      </div>

      {/* Documentation Section */}
      <DocumentationSection />
    </div>
  )
}

export default Dashboard
