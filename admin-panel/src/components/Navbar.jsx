import { useTranslation } from '../i18n/useTranslation'
import LanguageToggle from './LanguageToggle'
import './Navbar.css'

function Navbar({ onMenuClick }) {
  const { t } = useTranslation()

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <button className="menu-btn" onClick={onMenuClick}>
          ☰
        </button>
        <h1 className="navbar-title">{t('navbar.title')}</h1>
      </div>
      <div className="navbar-right">
        <span className="status-badge">● {t('navbar.online')}</span>
        <LanguageToggle />
        <button className="profile-btn">👤</button>
      </div>
    </nav>
  )
}

export default Navbar
