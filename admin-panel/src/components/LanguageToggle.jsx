import { useTranslation } from '../i18n/useTranslation'
import './LanguageToggle.css'

function LanguageToggle() {
  const { locale, setLocale } = useTranslation()

  const handleToggle = () => {
    setLocale(locale === 'en' ? 'es' : 'en')
  }

  return (
    <button className="language-toggle" onClick={handleToggle} title="Toggle language">
      🌐 {locale.toUpperCase()}
    </button>
  )
}

export default LanguageToggle
