import './AppDetail.css'

function AppDetail({ app }) {
  if (!app) {
    return (
      <div className="app-detail">
        <div className="app-detail-empty">
          <span className="app-detail-empty-icon">👈</span>
          <p>Select an app from the list to view its details.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="app-detail">
      <div className="app-detail-header">
        <h3>{app.name}</h3>
        <span className={`app-detail-status ${app.status || 'active'}`}>
          {app.status || 'active'}
        </span>
      </div>
      <div className="app-detail-meta">
        <span>Created: {new Date(app.createdAt).toLocaleString()}</span>
        <span>ID: {app.id}</span>
      </div>

      {/* Entities Section */}
      <div className="app-detail-section">
        <h4>📋 Entities ({(app.entities || []).length})</h4>
        {(app.entities || []).length === 0 ? (
          <p className="app-detail-none">No entities defined.</p>
        ) : (
          <div className="app-detail-entities">
            {app.entities.map((entity, idx) => (
              <div key={idx} className="app-detail-entity">
                <div className="app-detail-entity-name">{entity.entityName || entity.name || 'Unnamed'}</div>
                {(entity.fields || []).length > 0 && (
                  <table className="app-detail-fields-table">
                    <thead>
                      <tr>
                        <th>Field</th>
                        <th>Type</th>
                        <th>Required</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entity.fields.map((field, fIdx) => (
                        <tr key={fIdx}>
                          <td className="app-detail-field-name">{field.name}</td>
                          <td>{field.type}{field.ref ? ` → ${field.ref}` : ''}</td>
                          <td>{field.required ? '✅' : '—'}</td>
                          <td className="app-detail-field-details">
                            {formatFieldDetails(field)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Connections Section */}
      <div className="app-detail-section">
        <h4>🔗 Connections ({(app.connections || []).length})</h4>
        {(app.connections || []).length === 0 ? (
          <p className="app-detail-none">No connections configured.</p>
        ) : (
          <div className="app-detail-connections">
            {app.connections.map((conn, idx) => (
              <div key={idx} className="app-detail-connection">
                <span className="app-detail-connection-name">{conn.projectName || conn.name || 'Unnamed'}</span>
                <span className="app-detail-connection-framework">{conn.framework}</span>
                <span className="app-detail-connection-url">{conn.backendUrl}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Docker Config Section */}
      <div className="app-detail-section">
        <h4>🐳 Docker Config</h4>
        {!app.dockerConfig ? (
          <p className="app-detail-none">No Docker configuration.</p>
        ) : (
          <div className="app-detail-docker">
            <div className="app-detail-docker-row">
              <span className="app-detail-docker-label">Mode:</span>
              <span>{app.dockerConfig.mode || 'N/A'}</span>
            </div>
            {app.dockerConfig.frontendFramework && (
              <div className="app-detail-docker-row">
                <span className="app-detail-docker-label">Frontend:</span>
                <span>{app.dockerConfig.frontendFramework}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function formatFieldDetails(field) {
  const parts = []
  const v = field.validations || {}
  if (field.default != null && field.default !== '') parts.push(`default: ${field.default}`)
  if (v.minlength != null) parts.push(`minlength: ${v.minlength}`)
  if (v.maxlength != null) parts.push(`maxlength: ${v.maxlength}`)
  if (v.min != null) parts.push(`min: ${v.min}`)
  if (v.max != null) parts.push(`max: ${v.max}`)
  if (v.enum && v.enum.length > 0) parts.push(`enum: [${v.enum.join(', ')}]`)
  if (v.match) parts.push(`match: ${v.match}`)
  return parts.length > 0 ? parts.join(', ') : '—'
}

export default AppDetail
