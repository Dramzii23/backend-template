import { useState } from 'react'
import './AppList.css'

function AppList({ apps, selectedAppId, onSelect, onDelete, onExport }) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const sorted = [...apps].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  )

  const handleDelete = (id) => {
    setConfirmDeleteId(id)
  }

  const confirmDelete = () => {
    if (confirmDeleteId) {
      onDelete(confirmDeleteId)
      setConfirmDeleteId(null)
    }
  }

  const cancelDelete = () => {
    setConfirmDeleteId(null)
  }

  if (apps.length === 0) {
    return (
      <div className="app-list">
        <div className="app-list-empty">
          <span className="app-list-empty-icon">📦</span>
          <p>No saved apps yet.</p>
          <p className="app-list-empty-hint">
            Generate entities, connections, or Docker configs and save them as apps.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="app-list">
      <div className="app-list-items">
        {sorted.map((app) => (
          <div
            key={app.id}
            className={`app-list-item${app.id === selectedAppId ? ' active' : ''}`}
            onClick={() => onSelect(app.id)}
          >
            <div className="app-list-item-header">
              <span className="app-list-item-name">{app.name}</span>
              <span className={`app-list-item-status ${app.status || 'active'}`}>
                {app.status || 'active'}
              </span>
            </div>
            <div className="app-list-item-meta">
              <span>{new Date(app.createdAt).toLocaleDateString()}</span>
              <span>{(app.entities || []).length} entities</span>
              <span>{(app.connections || []).length} connections</span>
            </div>
            <div className="app-list-item-actions">
              <button
                className="app-list-action-btn export"
                onClick={(e) => { e.stopPropagation(); onExport(app.id) }}
                title="Export as JSON"
              >
                📤 Export
              </button>
              <button
                className="app-list-action-btn delete"
                onClick={(e) => { e.stopPropagation(); handleDelete(app.id) }}
                title="Delete app"
              >
                🗑️ Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {confirmDeleteId && (
        <div className="app-list-confirm-overlay" onClick={cancelDelete}>
          <div className="app-list-confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <h3>Confirm Delete</h3>
            <p>
              Are you sure you want to delete &quot;
              {apps.find((a) => a.id === confirmDeleteId)?.name || 'this app'}
              &quot;? This action cannot be undone.
            </p>
            <div className="app-list-confirm-actions">
              <button className="app-list-confirm-cancel" onClick={cancelDelete}>
                Cancel
              </button>
              <button className="app-list-confirm-delete" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AppList
