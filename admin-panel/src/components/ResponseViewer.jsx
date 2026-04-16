import { useState } from 'react'
import './ResponseViewer.css'

function getStatusColor(status) {
  if (status >= 200 && status < 300) return '#27ae60'
  if (status >= 400 && status < 500) return '#e67e22'
  if (status >= 500) return '#e74c3c'
  return '#95a5a6'
}

function formatBody(body) {
  if (body === null || body === undefined) return ''
  if (typeof body === 'string') {
    try {
      return JSON.stringify(JSON.parse(body), null, 2)
    } catch {
      return body
    }
  }
  return JSON.stringify(body, null, 2)
}

function ResponseViewer({ response }) {
  const [showHeaders, setShowHeaders] = useState(false)

  if (!response || response.status === null) {
    return (
      <div className="response-viewer">
        <div className="response-viewer-empty">
          Send a request to see the response here.
        </div>
      </div>
    )
  }

  const isError = response.status >= 400
  const headerEntries = Object.entries(response.headers || {}).filter(
    ([key]) => typeof response.headers[key] === 'string'
  )
  const formattedBody = formatBody(response.body)

  return (
    <div className="response-viewer">
      <div className="response-status-bar">
        <span
          className="response-status-code"
          style={{ backgroundColor: getStatusColor(response.status) }}
        >
          {response.status === 0 ? 'ERR' : response.status}
        </span>
        {response.time !== null && (
          <span className="response-time">{response.time} ms</span>
        )}
      </div>

      {/* Headers (collapsible) */}
      {headerEntries.length > 0 && (
        <div className="response-section">
          <div
            className="response-section-title"
            onClick={() => setShowHeaders(!showHeaders)}
          >
            {showHeaders ? '▾' : '▸'} Response Headers ({headerEntries.length})
          </div>
          {showHeaders && (
            <div className="response-headers-list">
              {headerEntries.map(([key, value]) => (
                <div key={key} className="response-header-entry">
                  <span className="response-header-key">{key}:</span>
                  <span className="response-header-value">{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Body */}
      <div className="response-section">
        <div className={`response-body-content${isError ? ' error-response' : ''}`}>
          <pre>{formattedBody || '(empty response)'}</pre>
        </div>
      </div>
    </div>
  )
}

export default ResponseViewer
