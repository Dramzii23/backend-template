import { useState } from 'react'
import './ConnectionForm.css'

const FRAMEWORKS = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular' },
  { value: 'svelte', label: 'Svelte' },
  { value: 'vanilla', label: 'Vanilla JS' },
]

function ConnectionForm({ onGenerate, loading }) {
  const [projectName, setProjectName] = useState('')
  const [framework, setFramework] = useState('react')
  const [backendUrl, setBackendUrl] = useState('http://localhost:3000')
  const [outputDir, setOutputDir] = useState('./src/api')
  const [urlWarning, setUrlWarning] = useState('')

  const checkBackendUrl = async (url) => {
    setUrlWarning('')
    if (!url) return
    try {
      await fetch(url.replace(/\/$/, '') + '/health', {
        mode: 'no-cors',
        signal: AbortSignal.timeout(3000),
      })
    } catch {
      setUrlWarning('Backend URL may be unreachable. Code generation will still proceed.')
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!projectName.trim()) return
    onGenerate({ projectName: projectName.trim(), framework, backendUrl, outputDir })
  }

  return (
    <form className="connection-form" onSubmit={handleSubmit}>
      <h3>🔗 New Connection</h3>

      <div className="connection-form-group">
        <label htmlFor="conn-project">Project Name</label>
        <input
          id="conn-project"
          type="text"
          placeholder="my-frontend"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          required
        />
      </div>

      <div className="connection-form-group">
        <label htmlFor="conn-framework">Framework</label>
        <select
          id="conn-framework"
          value={framework}
          onChange={(e) => setFramework(e.target.value)}
        >
          {FRAMEWORKS.map((fw) => (
            <option key={fw.value} value={fw.value}>{fw.label}</option>
          ))}
        </select>
      </div>

      <div className="connection-form-group">
        <label htmlFor="conn-backend-url">Backend URL</label>
        <input
          id="conn-backend-url"
          type="text"
          placeholder="http://localhost:3000"
          value={backendUrl}
          onChange={(e) => setBackendUrl(e.target.value)}
          onBlur={(e) => checkBackendUrl(e.target.value)}
        />
      </div>

      <div className="connection-form-group">
        <label htmlFor="conn-output-dir">Output Directory</label>
        <input
          id="conn-output-dir"
          type="text"
          placeholder="./src/api"
          value={outputDir}
          onChange={(e) => setOutputDir(e.target.value)}
        />
      </div>

      {urlWarning && (
        <div className="connection-form-warning">
          <span>⚠️</span>
          <span>{urlWarning}</span>
        </div>
      )}

      <div className="connection-form-actions">
        <button type="submit" className="primary-btn" disabled={loading || !projectName.trim()}>
          {loading ? '⏳ Generating...' : '⚡ Generate Code'}
        </button>
      </div>
    </form>
  )
}

export default ConnectionForm
