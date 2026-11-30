'use client'
/**
 * AuthContext — current admin session.
 *
 * Key stability rules that prevent render loops:
 *
 * 1. `readStoredAdmin` is a lazy useState initialiser — runs once on the
 *    client, never during SSR. No useEffect needed; no isLoading flicker.
 *
 * 2. `login`, `logout`, `refreshAdmin` are all useCallback with EMPTY dep
 *    arrays so their references are stable across every render. refreshAdmin
 *    uses the `setAdmin` functional form to read latest state without
 *    closing over `admin` directly (which would force a new callback ref on
 *    every admin change and cause context consumers to re-run effects).
 *
 * 3. The context value is memoized with useMemo so the Provider never
 *    produces a new object reference when only unrelated state changes —
 *    this is what actually stops the cascade.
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

/** Read from localStorage once, synchronously, as the initial state value. */
function readStoredAdmin(): Admin | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem('erp-admin')
    return raw ? (JSON.parse(raw) as Admin) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(readStoredAdmin)

  // Persist to localStorage whenever admin changes
  useEffect(() => {
    try {
      if (admin) {
        localStorage.setItem('erp-admin', JSON.stringify(admin))
      } else {
        localStorage.removeItem('erp-admin')
      }
    } catch {}
  }, [admin])

  // Stable reference — empty dep array, reads latest admin via setter form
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
  }, []) // stable — setAdmin is always stable

  // Stable reference — empty dep array
  const logout = useCallback(() => {
    setAdmin(null)
  }, [])

  // Stable reference — reads current admin id via functional setState
  // rather than closing over `admin`, which would change on every login.
  const refreshAdmin = useCallback(async () => {
    // We need the current id; read it from a local closure over setAdmin.
    // Use a ref trick: capture the value via setState's functional form.
    setAdmin(current => {
      if (!current) return current
      // Kick off async fetch; don't block the synchronous setter.
      fetch(`/api/admins/${current.id}`)
        .then(r => (r.ok ? r.json() : null))
        .then(data => { if (data) setAdmin(data) })
        .catch(() => {})
      return current // return unchanged so no extra re-render
    })
  }, []) // stable

  // Memoize the context value so consumers only re-render when admin
  // actually changes — not on every render of AuthProvider.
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
