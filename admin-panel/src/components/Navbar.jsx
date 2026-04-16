import './Navbar.css'

function Navbar({ onMenuClick }) {
  return (
    <nav className="navbar">
      <div className="navbar-left">
        <button className="menu-btn" onClick={onMenuClick}>
          ☰
        </button>
        <h1 className="navbar-title">Backend Template Admin</h1>
      </div>
      <div className="navbar-right">
        <span className="status-badge">● Online</span>
        <button className="profile-btn">👤</button>
      </div>
    </nav>
  )
}

export default Navbar
