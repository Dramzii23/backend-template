import './DockerModeSelector.css'

function DockerModeSelector({ mode, frontendConfig, onModeChange, onFrontendConfigChange, onGenerate, generating }) {
  return (
    <div className="docker-mode-selector">
      <h3>🐳 Docker Configuration</h3>
      <p className="docker-mode-selector-subtitle">
        Select a deployment mode and generate Docker files for your project.
      </p>

      <div className="docker-mode-cards">
        <button
          type="button"
          className={`docker-mode-card${mode === 'backend-only' ? ' active' : ''}`}
          onClick={() => onModeChange('backend-only')}
        >
          <div className="docker-mode-card-icon">🖥️</div>
          <div className="docker-mode-card-title">Backend Only</div>
          <div className="docker-mode-card-desc">Backend + MongoDB (2 services)</div>
        </button>

        <button
          type="button"
          className={`docker-mode-card${mode === 'full-stack' ? ' active' : ''}`}
          onClick={() => onModeChange('full-stack')}
        >
          <div className="docker-mode-card-icon">🌐</div>
          <div className="docker-mode-card-title">Frontend + Backend</div>
          <div className="docker-mode-card-desc">Frontend + Backend + MongoDB (3 services)</div>
        </button>
      </div>

      {mode === 'full-stack' && frontendConfig && (
        <div className="docker-frontend-config">
          <h4>Frontend Configuration</h4>

          <div className="docker-form-group">
            <label htmlFor="docker-framework">Framework</label>
            <select
              id="docker-framework"
              value={frontendConfig.framework}
              onChange={(e) => onFrontendConfigChange({ framework: e.target.value })}
            >
              <option value="">Select a framework...</option>
              <option value="react">React</option>
              <option value="vue">Vue</option>
              <option value="angular">Angular</option>
              <option value="svelte">Svelte</option>
              <option value="vanilla">Vanilla JS</option>
            </select>
          </div>

          <div className="docker-form-group">
            <label htmlFor="docker-project-dir">Project Directory</label>
            <input
              id="docker-project-dir"
              type="text"
              placeholder="./frontend"
              value={frontendConfig.projectDir}
              onChange={(e) => onFrontendConfigChange({ projectDir: e.target.value })}
            />
          </div>

          <div className="docker-form-group">
            <label htmlFor="docker-build-cmd">Build Command</label>
            <input
              id="docker-build-cmd"
              type="text"
              placeholder="npm run build"
              value={frontendConfig.buildCommand}
              onChange={(e) => onFrontendConfigChange({ buildCommand: e.target.value })}
            />
          </div>
        </div>
      )}

      <div className="docker-mode-actions">
        <button
          className="primary-btn"
          onClick={onGenerate}
          disabled={generating || (mode === 'full-stack' && frontendConfig && !frontendConfig.framework)}
        >
          {generating ? '⏳ Generating...' : '🔍 Generate Preview'}
        </button>
      </div>
    </div>
  )
}

export default DockerModeSelector
