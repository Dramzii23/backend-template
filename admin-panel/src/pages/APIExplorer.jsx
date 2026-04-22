import { useEffect, useMemo } from 'react'
import useApiStore from '../stores/apiStore'
import useProjectStore from '../stores/projectStore'
import useEntityStore from '../stores/entityStore'
import { useTranslation } from '../i18n/useTranslation'
import RouteList from '../components/RouteList'
import RequestBuilder from '../components/RequestBuilder'
import ResponseViewer from '../components/ResponseViewer'
import './Pages.css'

export function resourceMatchesEntity(resource, entityName) {
  const r = resource.toLowerCase()
  const n = entityName.toLowerCase()
  return r === n || r === n + 's' || r === n + 'es'
}

export function filterRoutesByProject(routes, entityNames) {
  const alwaysShow = new Set(['auth', 'health'])
  return routes.filter((route) => {
    const resource = (route.resource || '').toLowerCase()
    if (alwaysShow.has(resource)) return true
    return entityNames.some((name) => resourceMatchesEntity(resource, name))
  })
}

function APIExplorer() {
  const { t } = useTranslation()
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

  const getActiveProject = useProjectStore((s) => s.getActiveProject)
  const activeProjectId = useProjectStore((s) => s.activeProjectId)
  const existingEntities = useEntityStore((s) => s.existingEntities)

  const activeProject = activeProjectId ? getActiveProject() : null

  const entitySchemas = useMemo(() => {
    const entities = activeProject?.entities || existingEntities || []
    return entities.map((e) => ({
      entityName: e.entityName || e.name,
      fields: e.fields || [],
    }))
  }, [activeProject, existingEntities])

  useEffect(() => {
    loadRoutes()
  }, [loadRoutes])

  // Filter routes to show only project-relevant ones when a project is active
  const filteredRoutes = useMemo(() => {
    if (!activeProject || routes.length === 0) return routes
    const entityNames = activeProject.entities.map((e) => (e.entityName || e.name || ''))
    return filterRoutesByProject(routes, entityNames)
  }, [routes, activeProject])

  return (
    <div className="page api-explorer-page">
      <div className="api-explorer-header">
        <h1>{t('apiExplorer.title')}</h1>
        <div className="api-explorer-actions">
          <button className="primary-btn" onClick={loadRoutes} disabled={loading}>
            {loading && !selectedRoute ? `⏳ ${t('apiExplorer.loading')}` : `🔄 ${t('apiExplorer.refreshRoutes')}`}
          </button>
        </div>
      </div>

      <div className="api-explorer-token">
        {activeProject && (
          <div style={{
            background: '#eaf6ff',
            border: '1px solid #b8daff',
            borderRadius: 6,
            padding: '10px 14px',
            marginBottom: 12,
            fontSize: 13,
            color: '#2c3e50',
            lineHeight: 1.5,
          }}>
            📁 {t('apiExplorer.filterBanner', { name: activeProject.name, filtered: String(filteredRoutes.length), total: String(routes.length) })}
            <br />
            <span style={{ fontSize: 12, color: '#555' }}>{t('apiExplorer.filterBannerNote')}</span>
          </div>
        )}
        <label className="api-explorer-token-label" htmlFor="jwt-token-input">
          🔑 {t('apiExplorer.jwtTokenLabel')}
        </label>
        <input
          id="jwt-token-input"
          type="text"
          className="api-explorer-token-input"
          placeholder={t('apiExplorer.jwtTokenPlaceholder')}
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
            routes={filteredRoutes}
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
            entitySchemas={entitySchemas}
          />
          <ResponseViewer response={response} />
        </div>
      </div>
    </div>
  )
}

export default APIExplorer
