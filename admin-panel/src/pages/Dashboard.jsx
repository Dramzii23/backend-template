import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useHealthStore from '../stores/healthStore'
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

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>

      {/* Connection Status */}
      <div className={`connection-banner ${isOnline ? 'online' : 'offline'}`}>
        <div className="connection-info">
          <span className={`status-dot ${isOnline ? 'online' : isChecking ? 'checking' : 'offline'}`} />
          <span className="status-text">
            {isChecking ? 'Checking...' : isOnline ? 'Online' : 'Offline'}
          </span>
          {isOnline && serverTime && (
            <span className="server-time">Server: {formatTimestamp(serverTime)}</span>
          )}
        </div>
        {!isOnline && !isChecking && (
          <button className="retry-btn" onClick={checkHealth}>Retry</button>
        )}
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <h3>Status</h3>
            <p className="stat-value">{isChecking ? '...' : isOnline ? 'Online' : 'Offline'}</p>
            <p className="stat-label">Backend {isOnline ? 'active' : 'unreachable'}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⏱️</div>
          <div className="stat-content">
            <h3>Uptime</h3>
            <p className="stat-value">{formatUptime(uptime)}</p>
            <p className="stat-label">Server uptime</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🍃</div>
          <div className="stat-content">
            <h3>MongoDB</h3>
            <p className="stat-value">{mongoStatus || '—'}</p>
            <p className="stat-label">Database status</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⚙️</div>
          <div className="stat-content">
            <h3>Entities</h3>
            <p className="stat-value">{entityCount}</p>
            <p className="stat-label">Registered models</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📡</div>
          <div className="stat-content">
            <h3>Endpoints</h3>
            <p className="stat-value">{endpointCount}</p>
            <p className="stat-label">Available APIs</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-content">
            <h3>Saved Apps</h3>
            <p className="stat-value">{appCount}</p>
            <p className="stat-label">In localStorage</p>
          </div>
        </div>
      </div>

      {/* Backend URL Settings */}
      <div className="settings-section">
        <h2>Backend URL</h2>
        <div className="url-input-group">
          <input
            type="text"
            className="url-input"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="http://localhost:3000"
          />
          <button className="save-url-btn" onClick={handleUrlSave}>
            Save &amp; Reconnect
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="welcome-section">
        <h2>Quick Actions</h2>
        <div className="actions-grid">
          <button className="action-btn" onClick={() => navigate('/connections')}>
            <span>➕</span>
            <span>New Connection</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/generator')}>
            <span>⚙️</span>
            <span>Generate Entity</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/api')}>
            <span>📡</span>
            <span>Explore API</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/docker')}>
            <span>🐳</span>
            <span>Docker Export</span>
          </button>
          <button className="action-btn" onClick={() => navigate('/apps')}>
            <span>📦</span>
            <span>Manage Apps</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
