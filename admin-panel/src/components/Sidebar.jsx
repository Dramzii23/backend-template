import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import useProjectStore from '../stores/projectStore'
import { useTranslation } from '../i18n/useTranslation'
import './Sidebar.css'

function ProjectContextMenu() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [showProjectList, setShowProjectList] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()
  const { t } = useTranslation()

  const activeProjectId = useProjectStore((s) => s.activeProjectId)
  const getActiveProject = useProjectStore((s) => s.getActiveProject)
  const projects = useProjectStore((s) => s.projects)
  const loadProjects = useProjectStore((s) => s.loadProjects)
  const setActiveProject = useProjectStore((s) => s.setActiveProject)

  const activeProject = activeProjectId ? getActiveProject() : null

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
        setShowProjectList(false)
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen])

  const handleToggleMenu = () => {
    setMenuOpen((prev) => !prev)
    setShowProjectList(false)
  }

  const handleSelectProject = (id) => {
    setActiveProject(id)
    setMenuOpen(false)
    setShowProjectList(false)
  }

  const handleCreateNew = () => {
    navigate('/projects')
    setMenuOpen(false)
    setShowProjectList(false)
  }

  return (
    <div className="project-context-menu" ref={menuRef}>
      <div className="project-menu-trigger" onClick={handleToggleMenu}>
        {activeProject ? (
          <span>📁 {activeProject.name}</span>
        ) : (
          <span>📁 {t('sidebar.noProject')}</span>
        )}
        <span className="project-menu-arrow">{menuOpen ? '▲' : '▼'}</span>
      </div>

      {menuOpen && (
        <div className="project-menu-dropdown">
          {activeProject ? (
            <>
              <div
                className="project-menu-item"
                onClick={() => {
                  setShowProjectList((prev) => !prev)
                }}
              >
                🔄 {t('sidebar.changeProject')}
              </div>
              <div className="project-menu-item" onClick={handleCreateNew}>
                ➕ {t('sidebar.createNew')}
              </div>
            </>
          ) : (
            <>
              <div
                className="project-menu-item"
                onClick={() => {
                  setShowProjectList((prev) => !prev)
                }}
              >
                📂 {t('sidebar.openProject')}
              </div>
              <div className="project-menu-item" onClick={handleCreateNew}>
                ➕ {t('sidebar.createNew')}
              </div>
            </>
          )}

          {showProjectList && (
            <div className="project-list-inline">
              {projects.length === 0 ? (
                <div className="project-list-inline-item empty">{t('sidebar.noProjects')}</div>
              ) : (
                projects.map((p) => (
                  <div
                    key={p.id}
                    className={`project-list-inline-item ${p.id === activeProjectId ? 'active' : ''}`}
                    onClick={() => handleSelectProject(p.id)}
                  >
                    {p.name}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Sidebar({ isOpen }) {
  const location = useLocation()
  const { t } = useTranslation()

  const menuItems = [
    { path: '/', label: t('sidebar.dashboard'), icon: '📊' },
    { path: '/projects', label: t('sidebar.projects'), icon: '📁' },
    { path: '/connections', label: t('sidebar.connections'), icon: '🔌' },
    { path: '/generator', label: t('sidebar.generator'), icon: '⚙️' },
    { path: '/api', label: t('sidebar.apiExplorer'), icon: '📡' },
    { path: '/docker', label: t('sidebar.docker'), icon: '🐳' },
    { path: '/frontend', label: t('sidebar.frontend'), icon: '🖥️' },
    { path: '/apps', label: t('sidebar.apps'), icon: '📦' },
  ]

  return (
    <aside className={`sidebar ${isOpen ? 'open' : 'closed'}`}>
      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </Link>
        ))}
      </nav>
      <ProjectContextMenu />
      <div className="sidebar-footer">
        <p>v0.0.1</p>
      </div>
    </aside>
  )
}

export default Sidebar
