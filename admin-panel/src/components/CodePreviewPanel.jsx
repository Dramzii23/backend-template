import { useState } from 'react'
import './CodePreviewPanel.css'

function CodePreviewPanel({ files, onDownload, downloading }) {
  const filenames = Object.keys(files || {})
  const [activeTab, setActiveTab] = useState(filenames[0] || '')

  if (!files || filenames.length === 0) {
    return (
      <div className="code-preview-panel">
        <div className="code-preview-panel-empty">
          No generated files yet. Fill in the form and click "Generate Code".
        </div>
      </div>
    )
  }

  const selectedFile = activeTab && files[activeTab] ? activeTab : filenames[0]

  return (
    <div className="code-preview-panel">
      <div className="code-preview-panel-header">
        <h3>📄 Generated Client Code ({filenames.length} files)</h3>
        {onDownload && (
          <button
            className="code-preview-panel-download"
            onClick={onDownload}
            disabled={downloading}
          >
            {downloading ? '⏳ Packaging...' : '📦 Download ZIP'}
          </button>
        )}
      </div>
      <div className="code-preview-panel-tabs" role="tablist">
        {filenames.map((filename) => (
          <button
            key={filename}
            role="tab"
            aria-selected={filename === selectedFile}
            className={`code-panel-tab${filename === selectedFile ? ' active' : ''}`}
            onClick={() => setActiveTab(filename)}
          >
            {filename}
          </button>
        ))}
      </div>
      <div className="code-preview-panel-content">
        <pre>{files[selectedFile]}</pre>
      </div>
    </div>
  )
}

export default CodePreviewPanel
