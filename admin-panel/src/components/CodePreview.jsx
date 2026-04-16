import { useState } from 'react'
import './CodePreview.css'

function CodePreview({ preview }) {
  const filenames = Object.keys(preview || {})
  const [activeTab, setActiveTab] = useState(filenames[0] || '')

  if (!preview || filenames.length === 0) {
    return (
      <div className="code-preview">
        <div className="code-preview-empty">
          No preview available. Define your schema and click "Preview".
        </div>
      </div>
    )
  }

  const selectedFile = activeTab && preview[activeTab] ? activeTab : filenames[0]

  return (
    <div className="code-preview">
      <div className="code-preview-header">
        <h3>📄 Generated Files Preview ({filenames.length} files)</h3>
      </div>
      <div className="code-preview-tabs" role="tablist">
        {filenames.map((filename) => (
          <button
            key={filename}
            role="tab"
            aria-selected={filename === selectedFile}
            className={`code-tab${filename === selectedFile ? ' active' : ''}`}
            onClick={() => setActiveTab(filename)}
          >
            {filename.split('/').pop()}
          </button>
        ))}
      </div>
      <div className="code-preview-content">
        <pre>{preview[selectedFile]}</pre>
      </div>
    </div>
  )
}

export default CodePreview
