import { useState } from 'react'
import { useTranslation } from '../i18n/useTranslation'

const sections = [
  { key: 'dashboard', icon: '📊' },
  { key: 'projects', icon: '📁' },
  { key: 'entityGenerator', icon: '⚙️' },
  { key: 'apiExplorer', icon: '📡' },
  { key: 'connectionManager', icon: '🔌' },
  { key: 'dockerExporter', icon: '🐳' },
  { key: 'frontendGenerator', icon: '🖥️' },
  { key: 'appsManager', icon: '📦' },
]

function DocumentationSection() {
  const { t } = useTranslation()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [expandedSections, setExpandedSections] = useState(new Set())

  const toggleSubsection = (key) => {
    setExpandedSections((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
      border: '1px solid #2a2a4a',
      borderRadius: '12px',
      padding: '20px',
      marginTop: '20px',
    }}>
      <div
        onClick={() => setIsCollapsed(!isCollapsed)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          userSelect: 'none',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#e0e0e0' }}>
          📖 {t('docs.title')}
        </h2>
        <span style={{ fontSize: '0.85rem', color: '#888' }}>
          {isCollapsed ? `▶ ${t('docs.expand')}` : `▼ ${t('docs.collapse')}`}
        </span>
      </div>

      {!isCollapsed && (
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {sections.map((section) => {
            const isOpen = expandedSections.has(section.key)
            return (
              <div key={section.key} style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid #2a2a4a',
                borderRadius: '8px',
                overflow: 'hidden',
              }}>
                <div
                  onClick={() => toggleSubsection(section.key)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '12px 14px',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  <span style={{ fontSize: '1.1rem' }}>{section.icon}</span>
                  <span style={{ color: '#e0e0e0', fontWeight: 500, fontSize: '0.95rem', flex: 1 }}>
                    {t(`docs.${section.key}.title`)}
                  </span>
                  <span style={{ color: '#666', fontSize: '0.8rem' }}>{isOpen ? '▼' : '▶'}</span>
                </div>

                {isOpen && (
                  <div style={{ padding: '0 14px 14px', color: '#aaa', fontSize: '0.88rem', lineHeight: 1.6 }}>
                    <p style={{ margin: '0 0 10px 0' }}>
                      {t(`docs.${section.key}.purpose`)}
                    </p>
                    <ul style={{ margin: '0 0 10px 0', paddingLeft: '18px' }}>
                      {[1, 2, 3, 4].map((i) => (
                        <li key={i} style={{ marginBottom: '4px' }}>
                          {t(`docs.${section.key}.features.${i}`)}
                        </li>
                      ))}
                    </ul>
                    <p style={{ margin: 0, color: '#888', fontStyle: 'italic', fontSize: '0.85rem' }}>
                      {t(`docs.${section.key}.usage`)}
                    </p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default DocumentationSection
