'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import BottomNav from '@/components/BottomNav'
import LoginForm from '@/components/LoginForm'
import { useAuth } from '@/lib/AuthContext'
import { useLocale } from '@/lib/LocaleContext'
import { canAccessRoute, getVisibleTabs } from '@/lib/permissions'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { admin } = useAuth()
  const { t, dir } = useLocale()
  const pathname = usePathname()
  const router   = useRouter()

  // After mount the client has hydrated — auth overlays are safe to show.
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  // Track whether we already issued a redirect for this (admin, pathname)
  // pair so we never redirect more than once per navigation event.
  // Using a ref here is correct: we want to mutate without triggering a
  // re-render, and the effect already runs when admin/pathname change.
  const redirectedRef = useRef<string>('')

  useEffect(() => {
    // No admin → show login overlay, nothing to redirect.
    if (!admin) {
      redirectedRef.current = ''
      return
    }

    // Build a stable key for this (admin-id, pathname) combo.
    const key = `${admin.id}:${pathname}`

    // We already processed this exact combination — do not redirect again.
    if (redirectedRef.current === key) return

    if (!canAccessRoute(admin, pathname)) {
      const tabs   = getVisibleTabs(admin)
      const target = tabs[0]?.href ?? '/'

      // Guard: if we would redirect to where we already are, do nothing.
      if (target === pathname) {
        redirectedRef.current = key
        return
      }

      redirectedRef.current = key
      router.replace(target)
    } else {
      // Route is accessible — record it so a future re-run doesn't redirect.
      redirectedRef.current = key
    }
  }, [admin, pathname, router])

  const showLoginOverlay = mounted && !admin
  const showAccessVeil   = mounted && !!admin && !canAccessRoute(admin, pathname)

  return (
    <>
      <div
        className="page-shell"
        style={mounted && !admin ? { visibility: 'hidden' } : undefined}
        suppressHydrationWarning
      >
        <Sidebar />
        <main className="main-content">
          <div className="main-inner">
            {children}
          </div>
        </main>
        <BottomNav />
      </div>

      {showLoginOverlay && (
        <div style={{ ...overlay, padding: '2rem', overflowY: 'auto' }} dir={dir}>
          <LoginForm />
        </div>
      )}

      {showAccessVeil && (
        <div style={{ ...overlay, backdropFilter: 'blur(4px)' }} dir={dir}>
          <div style={{
            fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600,
            backgroundColor: 'var(--bg-card)', padding: '1.5rem 2rem',
            borderRadius: 12, border: '1px solid var(--border-default)',
            textAlign: 'center',
          }}>
            {t('access_denied')} — {t('access_redirecting')}
          </div>
        </div>
      )}
    </>
  )
}

const overlay: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 9999,
  backgroundColor: 'var(--bg-page)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}
