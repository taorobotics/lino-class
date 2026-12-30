import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ChevronDown, Globe } from 'lucide-react'
import { languages, parseLocale, type Locale } from './i18n'
import { messages } from './messages'

const key = 'lino-class.locale'
function initialLanguage(): Locale {
  const requested = parseLocale(new URLSearchParams(location.search).get('lang'))
  if (requested) return requested
  try {
    const stored = parseLocale(localStorage.getItem(key))
    if (stored) return stored
  } catch {
    /* Storage may be disabled in a private window. */
  }
  return 'zh-CN'
}

const Language = createContext<{ locale: Locale; changeLanguage: (locale: Locale) => void }>({
  locale: 'zh-CN',
  changeLanguage: () => {},
})

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState(initialLanguage)
  useEffect(() => {
    const t = messages[locale]
    document.documentElement.lang = locale
    document.title = 'Lino Class · ' + t.appTitle
    document.querySelector('meta[name=description]')?.setAttribute('content', t.description)
    try {
      localStorage.setItem(key, locale)
    } catch {
      /* The URL still carries the language. */
    }
  }, [locale])

  function changeLanguage(next: Locale) {
    const url = new URL(location.href)
    url.searchParams.set('lang', next === 'zh-CN' ? 'zh' : next)
    history.replaceState(history.state, '', url)
    setLocale(next)
  }

  return <Language.Provider value={{ locale, changeLanguage }}>{children}</Language.Provider>
}

export function useLanguage() {
  const { locale, changeLanguage } = useContext(Language)
  return { locale, changeLanguage, t: messages[locale] }
}

export function LanguagePicker() {
  const { locale, changeLanguage, t } = useLanguage()
  return (
    <label className="languagePicker" title={t.language}>
      <Globe />
      <span>{languages[locale]}</span>
      <ChevronDown />
      <select
        aria-label={t.language}
        value={locale}
        onChange={(e) => changeLanguage(e.target.value as Locale)}
      >
        {Object.entries(languages).map(([id, label]) => (
          <option key={id} value={id} lang={id}>
            {label}
          </option>
        ))}
      </select>
    </label>
  )
}
