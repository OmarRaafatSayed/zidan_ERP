'use client'
/**
 * LocaleContext ââ AR / EN language + RTL/LTR switching.
 *
 * Stability rules (zero render loops):
 * - Initial locale read from localStorage synchronously via lazy useState.
 * - `setLocale` is wrapped in useCallback with empty deps ââ stable forever.
 * - Context value is memoized so consumers only re-render when locale changes.
 * - document.documentElement mutations happen inside useEffect only.
 */
import React, {
  createContext, useContext, useEffect,
  useState, useCallback, useMemo,
} from 'react'
import type { Locale, Dict } from './i18n'
import { DICTS, translate, getMonthName, getMonthNames } from './i18n'

interface LocaleCtx {
  locale: Locale
  dir: 'rtl' | 'ltr'
  t: (key: keyof Dict) => string
  monthName: (m: number) => string
  monthNames: () => string[]
  setLocale: (l: Locale) => void
  toggleLocale: () => void
}

const LocaleContext = createContext<LocaleCtx>({
  locale: 'ar',
  dir: 'rtl',
  t: (k) => String(k),
  monthName: () => '',
  monthNames: () => [],
  setLocale: () => {},
  toggleLocale: () => {},
})

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'ar'
  try {
    const v = localStorage.getItem('erp-locale')
    return v === 'en' ? 'en' : 'ar'
  } catch {
    return 'ar'
  }
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale)

  // Apply dir + lang to <html> and persist whenever locale changes
  useEffect(() => {
    const root = document.documentElement
    if (locale === 'ar') {
      root.setAttribute('lang', 'ar')
      root.setAttribute('dir', 'rtl')
    } else {
      root.setAttribute('lang', 'en')
      root.setAttribute('dir', 'ltr')
    }
    try { localStorage.setItem('erp-locale', locale) } catch {}
  }, [locale])

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l)
  }, [])

  const toggleLocale = useCallback(() => {
    setLocaleState(prev => (prev === 'ar' ? 'en' : 'ar'))
  }, [])

  const value = useMemo<LocaleCtx>(() => ({
    locale,
    dir: locale === 'ar' ? 'rtl' : 'ltr',
    t: (key: keyof Dict) => translate(locale, key),
    monthName: (m: number) => getMonthName(locale, m),
    monthNames: () => getMonthNames(locale),
    setLocale,
    toggleLocale,
  }), [locale, setLocale, toggleLocale])

  return (
    <LocaleContext.Provider value={value}>
      {children}
    </LocaleContext.Provider>
  )
}

export function useLocale() {
  return useContext(LocaleContext)
}
