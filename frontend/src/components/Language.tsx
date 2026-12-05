import { useCallback, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { LanguageContext, TRANSLATIONS } from './languageContext'
import type { SiteLanguage, TranslationKey } from './languageContext'

const STORAGE_KEY = 'jengajamii_lang'

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<SiteLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      return saved === 'sw' ? 'sw' : 'en'
    } catch {
      return 'en'
    }
  })

  const setLang = useCallback((nextLang: SiteLanguage) => {
    setLangState(nextLang)
    try {
      window.localStorage.setItem(STORAGE_KEY, nextLang)
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [])

  const t = useCallback(
    (key: TranslationKey) => TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key],
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
