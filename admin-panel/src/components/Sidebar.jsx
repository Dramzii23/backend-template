import { Link, useLocation } from 'react-router-dom'
import './Sidebar.css'

function Sidebar({ isOpen }) {
  const location = useLocation()

  const menuItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/connections', label: 'Conexiones', icon: '🔌' },
    { path: '/generator', label: 'Generador', icon: '⚙️' },
    { path: '/api', label: 'API Explorer', icon: '📡' },
    { path: '/docker', label: 'Docker Export', icon: '🐳' },
    { path: '/frontend', label: 'Frontend', icon: '🖥️' },
    { path: '/apps', label: 'Apps', icon: '📦' },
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
      <div className="sidebar-footer">
        <p>v0.0.1</p>
      </div>
    </aside>
  )
}

export default Sidebar
