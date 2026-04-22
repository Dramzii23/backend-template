import { useState, useEffect, useMemo } from 'react'
import './RequestBuilder.css'

const AUTO_FIELDS = new Set(['_id', 'createdAt', 'updatedAt', '__v'])

const PLACEHOLDER_MAP = {
  String: '',
  Number: 0,
  Boolean: false,
  Date: '2024-01-01T00:00:00.000Z',
  ObjectId: '<id>',
}

export function generateBodyTemplate(fields) {
  if (!fields || fields.length === 0) return null
  const filtered = fields.filter((f) => !AUTO_FIELDS.has(f.name))
  if (filtered.length === 0) return null
  const obj = {}
  for (const field of filtered) {
    obj[field.name] = PLACEHOLDER_MAP[field.type] !== undefined
      ? PLACEHOLDER_MAP[field.type]
      : ''
  }
  return JSON.stringify(obj, null, 2)
}

const METHOD_COLORS = {
  GET: '#27ae60',
  POST: '#3498db',
  PUT: '#e67e22',
  DELETE: '#e74c3c',
  PATCH: '#9b59b6',
}

function extractPathParams(path) {
  const matches = path.match(/:([a-zA-Z_]+)/g)
  if (!matches) return []
  return matches.map((m) => m.slice(1))
}

function RequestBuilder({ route, request, onUpdateRequest, onSend, loading, entitySchemas = [] }) {
  const [queryPairs, setQueryPairs] = useState([])
  const [headerPairs, setHeaderPairs] = useState([])

  const pathParams = useMemo(
    () => (route ? extractPathParams(route.path) : []),
    [route]
  )

  // Find matching entity schema for the current route's resource
  const matchingSchema = useMemo(() => {
    if (!route?.resource || !entitySchemas || entitySchemas.length === 0) return null
    const resource = route.resource.toLowerCase()
    return entitySchemas.find((s) => {
      const name = s.entityName.toLowerCase()
      // Match singular (Product) or plural (Products) resource names
      return resource === name || resource === name + 's' || resource === name + 'es'
        || resource.startsWith(name)
    }) || null
  }, [route, entitySchemas])

  // Sync header pairs from request.headers when route changes
  useEffect(() => {
    if (!request) return
    const pairs = Object.entries(request.headers || {}).map(([key, value]) => ({
      key,
      value,
    }))
    setHeaderPairs(pairs.length > 0 ? pairs : [])
    setQueryPairs([])
  }, [route])

  // Auto-fill body when a POST/PUT/PATCH route is first selected (if body is empty and schema exists)
  useEffect(() => {
    if (!route || !request) return
    const showBody = ['POST', 'PUT', 'PATCH'].includes(route.method)
    if (showBody && !request.body && matchingSchema) {
      const template = generateBodyTemplate(matchingSchema.fields)
      if (template) {
        onUpdateRequest('body', template)
      }
    }
  }, [route, matchingSchema])

  if (!route) {
    return (
      <div className="request-builder">
        <div className="request-builder-empty">
          Select an endpoint from the list to build a request.
        </div>
      </div>
    )
  }

  const handleParamChange = (paramName, value) => {
    const newParams = { ...request.params, [paramName]: value }
    onUpdateRequest('params', newParams)
  }

  const handleQueryChange = (index, field, value) => {
    const updated = [...queryPairs]
    updated[index] = { ...updated[index], [field]: value }
    setQueryPairs(updated)
    const queryObj = {}
    for (const pair of updated) {
      if (pair.key) queryObj[pair.key] = pair.value
    }
    onUpdateRequest('query', queryObj)
  }

  const addQueryPair = () => setQueryPairs([...queryPairs, { key: '', value: '' }])

  const removeQueryPair = (index) => {
    const updated = queryPairs.filter((_, i) => i !== index)
    setQueryPairs(updated)
    const queryObj = {}
    for (const pair of updated) {
      if (pair.key) queryObj[pair.key] = pair.value
    }
    onUpdateRequest('query', queryObj)
  }

  const handleHeaderChange = (index, field, value) => {
    const updated = [...headerPairs]
    updated[index] = { ...updated[index], [field]: value }
    setHeaderPairs(updated)
    const headersObj = {}
    for (const pair of updated) {
      if (pair.key) headersObj[pair.key] = pair.value
    }
    onUpdateRequest('headers', headersObj)
  }

  const addHeaderPair = () => setHeaderPairs([...headerPairs, { key: '', value: '' }])

  const removeHeaderPair = (index) => {
    const updated = headerPairs.filter((_, i) => i !== index)
    setHeaderPairs(updated)
    const headersObj = {}
    for (const pair of updated) {
      if (pair.key) headersObj[pair.key] = pair.value
    }
    onUpdateRequest('headers', headersObj)
  }

  const showBody = ['POST', 'PUT', 'PATCH'].includes(route.method)

  return (
    <div className="request-builder">
      <div className="request-builder-header">
        <span
          className="route-method"
          style={{ backgroundColor: METHOD_COLORS[route.method] || '#95a5a6' }}
        >
          {route.method}
        </span>
        <span className="route-path">{route.path}</span>
      </div>

      {/* URL Params */}
      {pathParams.length > 0 && (
        <div className="request-section">
          <div className="request-section-title">URL Parameters</div>
          {pathParams.map((param) => (
            <div key={param} className="kv-row">
              <span className="kv-label">:{param}</span>
              <input
                type="text"
                placeholder={`Value for ${param}`}
                value={request.params?.[param] || ''}
                onChange={(e) => handleParamChange(param, e.target.value)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Query Params */}
      <div className="request-section">
        <div className="request-section-title">Query Parameters</div>
        {queryPairs.map((pair, idx) => (
          <div key={idx} className="kv-row">
            <input
              type="text"
              placeholder="Key"
              value={pair.key}
              onChange={(e) => handleQueryChange(idx, 'key', e.target.value)}
            />
            <input
              type="text"
              placeholder="Value"
              value={pair.value}
              onChange={(e) => handleQueryChange(idx, 'value', e.target.value)}
            />
            <button className="kv-remove-btn" onClick={() => removeQueryPair(idx)}>×</button>
          </div>
        ))}
        <button className="kv-add-btn" onClick={addQueryPair}>+ Add Query Param</button>
      </div>

      {/* Headers */}
      <div className="request-section">
        <div className="request-section-title">Headers</div>
        {headerPairs.map((pair, idx) => (
          <div key={idx} className="kv-row">
            <input
              type="text"
              placeholder="Header name"
              value={pair.key}
              onChange={(e) => handleHeaderChange(idx, 'key', e.target.value)}
            />
            <input
              type="text"
              placeholder="Header value"
              value={pair.value}
              onChange={(e) => handleHeaderChange(idx, 'value', e.target.value)}
            />
            <button className="kv-remove-btn" onClick={() => removeHeaderPair(idx)}>×</button>
          </div>
        ))}
        <button className="kv-add-btn" onClick={addHeaderPair}>+ Add Header</button>
      </div>

      {/* Body */}
      {showBody && (
        <div className="request-section">
          <div className="request-section-title">
            Request Body (JSON)
            {matchingSchema && (
              <button
                className="kv-add-btn"
                style={{ marginLeft: 8, display: 'inline' }}
                onClick={() => {
                  const template = generateBodyTemplate(matchingSchema.fields)
                  if (template) onUpdateRequest('body', template)
                }}
              >
                📋 Generar template
              </button>
            )}
          </div>
          <textarea
            className="body-editor"
            placeholder='{ "key": "value" }'
            value={request.body || ''}
            onChange={(e) => onUpdateRequest('body', e.target.value)}
          />
        </div>
      )}

      <button
        className="send-btn"
        onClick={onSend}
        disabled={loading}
      >
        {loading ? '⏳ Sending...' : '🚀 Send Request'}
      </button>
    </div>
  )
}

export default RequestBuilder
