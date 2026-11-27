import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react'
import { translations } from '../i18n/translations'
import { adminTranslations } from '../i18n/admin'

const LanguageContext = createContext(null)
const STORAGE_KEY = 'dalaa.lang'

function get(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj)
}

function initialLang() {
  try {
    const url = new URL(window.location.href).searchParams.get('lang')
    if (url === 'ar' || url === 'en') return url
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'ar' || saved === 'en') return saved
  } catch {
    /* ignore */
  }
  return null // fall back to store default (settings) or Arabic
}

export function LanguageProvider({ children, defaultLang = 'ar' }) {
  const [chosen, setChosen] = useState(initialLang)
  const lang = chosen || defaultLang || 'ar'
  const dir = lang === 'ar' ? 'rtl' : 'ltr'

  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
  }, [lang, dir])

  const setLang = useCallback((l) => {
    setChosen(l)
    try {
      localStorage.setItem(STORAGE_KEY, l)
    } catch {
      /* ignore */
    }
  }, [])

  const t = useCallback(
    (key, vars) => {
      let value = get(translations[lang], key)
      if (value === undefined) value = get(adminTranslations[lang], key)
      if (value === undefined) value = get(translations.ar, key) ?? get(adminTranslations.ar, key) ?? key
      if (typeof value === 'string' && vars) {
        value = value.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m))
      }
      return value
    },
    [lang],
  )

  const value = useMemo(
    () => ({ lang, dir, isRTL: dir === 'rtl', setLang, toggle: () => setLang(lang === 'ar' ? 'en' : 'ar'), t }),
    [lang, dir, setLang, t],
  )
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLang() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider')
  return ctx
}
