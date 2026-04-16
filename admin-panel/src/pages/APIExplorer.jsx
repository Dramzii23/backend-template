import { useEffect } from 'react'
import useApiStore from '../stores/apiStore'
import RouteList from '../components/RouteList'
import RequestBuilder from '../components/RequestBuilder'
import ResponseViewer from '../components/ResponseViewer'
import './Pages.css'

function APIExplorer() {
  const routes = useApiStore((s) => s.routes)
  const selectedRoute = useApiStore((s) => s.selectedRoute)
  const request = useApiStore((s) => s.request)
  const response = useApiStore((s) => s.response)
  const jwtToken = useApiStore((s) => s.jwtToken)
  const loading = useApiStore((s) => s.loading)
  const loadRoutes = useApiStore((s) => s.loadRoutes)
  const selectRoute = useApiStore((s) => s.selectRoute)
  const updateRequest = useApiStore((s) => s.updateRequest)
  const sendRequest = useApiStore((s) => s.sendRequest)
  const setJwtToken = useApiStore((s) => s.setJwtToken)

  useEffect(() => {
    loadRoutes()
  }, [loadRoutes])

  return (
    <div className="page api-explorer-page">
      <div className="api-explorer-header">
        <h1>API Explorer</h1>
        <div className="api-explorer-actions">
          <button className="primary-btn" onClick={loadRoutes} disabled={loading}>
            {loading && !selectedRoute ? '⏳ Loading...' : '🔄 Refresh Routes'}
          </button>
        </div>
      </div>

      <div className="api-explorer-token">
        <label className="api-explorer-token-label" htmlFor="jwt-token-input">
          🔑 JWT Token
        </label>
        <input
          id="jwt-token-input"
          type="text"
          className="api-explorer-token-input"
          placeholder="Paste your JWT token here for authenticated requests..."
          value={jwtToken || ''}
          onChange={(e) => setJwtToken(e.target.value)}
        />
        {jwtToken && (
          <button
            className="api-explorer-token-clear"
            onClick={() => setJwtToken('')}
            title="Clear token"
          >
            ✕
          </button>
        )}
      </div>

      <div className="api-explorer-layout">
        <div className="api-explorer-left">
          <RouteList
            routes={routes}
            selectedRoute={selectedRoute}
            onSelectRoute={selectRoute}
          />
        </div>
        <div className="api-explorer-right">
          <RequestBuilder
            route={selectedRoute}
            request={request}
            onUpdateRequest={updateRequest}
            onSend={sendRequest}
            loading={loading}
          />
          <ResponseViewer response={response} />
        </div>
      </div>
    </div>
  )
}

export default APIExplorer
