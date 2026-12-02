'use client'
/**
 * ThemeContext ââ Night / Light mode toggle
 *
 * Persists to localStorage. Applies `data-theme="light"` on <html> for
 * light mode; no attribute for dark mode (default).
 * All CSS tokens are overridden via [data-theme="light"] in globals.css.
 *
 * Stability: theme is read synchronously via a lazy useState initialiser
 * (runs once, client-only). The useEffect only syncs to <html> and
 * localStorage when the value actually changes ââ no mount-time re-render.
 */
import React, {
  createContext, useContext, useEffect, useState, useCallback,
} from 'react'

type Theme = 'dark' | 'light'

interface ThemeCtx {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeCtx>({
  theme: 'dark',
  toggleTheme: () => {},
})

function readStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'dark'
  try {
    const stored = localStorage.getItem('erp-theme')
    return stored === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Lazy initialiser: runs once on the client, avoids a useEffect-driven
  // second render that caused churn in the render cascade.
  const [theme, setTheme] = useState<Theme>(readStoredTheme)

  // Sync <html data-theme> and localStorage whenever theme changes.
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'light') {
      root.setAttribute('data-theme', 'light')
    } else {
      root.removeAttribute('data-theme')
    }
    try { localStorage.setItem('erp-theme', theme) } catch {}
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme(t => (t === 'dark' ? 'light' : 'dark'))
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return useContext(ThemeContext)
}
