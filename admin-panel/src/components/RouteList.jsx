import { useMemo } from 'react'
import './RouteList.css'

const METHOD_COLORS = {
  GET: '#27ae60',
  POST: '#3498db',
  PUT: '#e67e22',
  DELETE: '#e74c3c',
  PATCH: '#9b59b6',
}

function RouteList({ routes, selectedRoute, onSelectRoute }) {
  const grouped = useMemo(() => {
    const groups = {}
    for (const route of routes) {
      const resource = route.resource || 'Other'
      if (!groups[resource]) groups[resource] = []
      groups[resource].push(route)
    }
    return groups
  }, [routes])

  if (!routes || routes.length === 0) {
    return (
      <div className="route-list">
        <div className="route-list-empty">
          No routes loaded. Click "Load Routes" to fetch endpoints.
        </div>
      </div>
    )
  }

  return (
    <div className="route-list">
      <div className="route-list-header">
        <h3>📡 Endpoints ({routes.length})</h3>
      </div>
      <div className="route-list-groups">
        {Object.entries(grouped).map(([resource, resourceRoutes]) => (
          <div key={resource} className="route-group">
            <div className="route-group-title">{resource}</div>
            {resourceRoutes.map((route, idx) => {
              const isSelected =
                selectedRoute &&
                selectedRoute.method === route.method &&
                selectedRoute.path === route.path
              const hasAuth = route.middlewares?.includes('authMiddleware')
              return (
                <button
                  key={`${route.method}-${route.path}-${idx}`}
                  className={`route-item${isSelected ? ' selected' : ''}`}
                  onClick={() => onSelectRoute(route)}
                >
                  <span
                    className="route-method"
                    style={{ backgroundColor: METHOD_COLORS[route.method] || '#95a5a6' }}
                  >
                    {route.method}
                  </span>
                  <span className="route-path">{route.path}</span>
                  {hasAuth && <span className="route-auth" title="Requires authentication">🔒</span>}
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

export default RouteList
