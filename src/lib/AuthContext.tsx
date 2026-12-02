'use client'
import React, {
  createContext, useContext, useCallback, useMemo,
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

// ââââ TEMPORARY: bypass login until DB is connected ââââââââââââââââââââââââââââââââââââââââââââââââââââ
const BYPASS_ADMIN: Admin = {
  id: 1,
  username: 'admin',
  displayName: 'Ø§ÙÙâ¦Ø³Ø¤ÙÙ Ø§ÙØ±Ø¦ÙØ³Ù',
  role: 'super_admin',
  allowedTabs: [],
  isActive: true,
}
// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

const AuthContext = createContext<AuthCtx>({
  admin: BYPASS_ADMIN,
  login: async () => true,
  logout: () => {},
  refreshAdmin: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const login         = useCallback(async () => true,  [])
  const logout        = useCallback(() => {},           [])
  const refreshAdmin  = useCallback(async () => {},     [])

  const value = useMemo<AuthCtx>(
    () => ({ admin: BYPASS_ADMIN, login, logout, refreshAdmin }),
    [login, logout, refreshAdmin]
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
