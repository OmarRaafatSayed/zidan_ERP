'use client'
/**
 * AuthContext — current admin session.
 *
 * Stability rules (zero render loops):
 *
 * 1. `readStoredAdmin` is a lazy useState initialiser — runs once on the
 *    client, never during SSR. No useEffect needed; no mount-time re-render.
 *
 * 2. `login`, `logout`, `refreshAdmin` use useCallback with EMPTY dep arrays
 *    so their references are stable forever.
 *
 * 3. The context value is memoized with useMemo so consumers only re-render
 *    when `admin` actually changes.
 *
 * 4. SESSION_VERSION lets us force a re-login after breaking schema changes
 *    by bumping the constant. Any browser with an old version key auto-clears
 *    its stored session on the next page load.
 */
import React, {
  createContext, useContext, useEffect,
  useState, useCallback, useMemo,
} from 'react'

export interface Admin {
  id: number
  username: string
  displayName: string
  role: 'super_admin' | 'admin'
  allowedTabs: string[]
  isActive: boolean
}

interface AuthCtx {
  admin: Admin | null
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
  refreshAdmin: () => Promise<void>
}

const AuthContext = createContext<AuthCtx>({
  admin: null,
  login: async () => false,
  logout: () => {},
  refreshAdmin: async () => {},
})

/**
 * Bump this string to force all browsers to re-login after a breaking
 * schema / session-shape change.
 */
const SESSION_VERSION = 'v2'
const SESSION_KEY     = 'erp-admin'
const VERSION_KEY     = 'erp-session-ver'

/**
 * Read the stored admin synchronously (lazy useState initialiser).
 * Clears the stored session when the version key doesn't match — this
 * is what handles stale sessions from before a schema migration without
 * needing a useEffect that would cause a second render.
 */
function readStoredAdmin(): Admin | null {
  if (typeof window === 'undefined') return null
  try {
    const storedVer = localStorage.getItem(VERSION_KEY)
    if (storedVer !== SESSION_VERSION) {
      // Stale or missing version — wipe and start clean.
      localStorage.removeItem(SESSION_KEY)
      localStorage.setItem(VERSION_KEY, SESSION_VERSION)
      return null
    }
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Admin) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(readStoredAdmin)

  // Persist to localStorage whenever admin changes.
  useEffect(() => {
    try {
      if (admin) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(admin))
        localStorage.setItem(VERSION_KEY, SESSION_VERSION)
      } else {
        localStorage.removeItem(SESSION_KEY)
        // Keep VERSION_KEY so the next fresh login doesn't wipe again.
      }
    } catch {}
  }, [admin])

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      if (res.ok) {
        const data = await res.json()
        setAdmin(data.admin)
        return true
      }
      return false
    } catch {
      return false
    }
  }, [])

  const logout = useCallback(() => {
    setAdmin(null)
  }, [])

  const refreshAdmin = useCallback(async () => {
    setAdmin(current => {
      if (!current) return current
      fetch(`/api/admins/${current.id}`)
        .then(r => (r.ok ? r.json() : null))
        .then(data => { if (data) setAdmin(data) })
        .catch(() => {})
      return current
    })
  }, [])

  const value = useMemo<AuthCtx>(
    () => ({ admin, login, logout, refreshAdmin }),
    [admin, login, logout, refreshAdmin]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
