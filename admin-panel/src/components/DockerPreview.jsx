import { useState } from 'react'
import './DockerPreview.css'

function DockerPreview({ files, onExport, exporting }) {
  const filenames = Object.keys(files || {})
  const [activeTab, setActiveTab] = useState(filenames[0] || '')

  if (!files || filenames.length === 0) {
    return (
      <div className="docker-preview">
        <div className="docker-preview-empty">
          No generated files yet. Select a mode and click "Generate Preview".
        </div>
      </div>
    )
  }

  const selectedFile = activeTab && files[activeTab] ? activeTab : filenames[0]

  return (
    <div className="docker-preview">
      <div className="docker-preview-header">
        <h3>🐳 Docker Files ({filenames.length} files)</h3>
        {onExport && (
          <button
            className="docker-preview-export"
            onClick={onExport}
            disabled={exporting}
          >
            {exporting ? '⏳ Packaging...' : '📦 Export ZIP'}
          </button>
        )}
      </div>
      <div className="docker-preview-tabs" role="tablist">
        {filenames.map((filename) => (
          <button
            key={filename}
            role="tab"
            aria-selected={filename === selectedFile}
            className={`docker-preview-tab${filename === selectedFile ? ' active' : ''}`}
            onClick={() => setActiveTab(filename)}
          >
            {filename}
          </button>
        ))}
      </div>
      <div className="docker-preview-content">
        <pre>{files[selectedFile]}</pre>
      </div>
    </div>
  )
}

export default DockerPreview
