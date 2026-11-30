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
  const pathname  = usePathname()
  const router    = useRouter()

  // mounted guard: until the client has hydrated we don't apply
  // auth-dependent styles, so server HTML and first client render match.
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const lastRedirectSource = useRef<string | null>(null)

  useEffect(() => {
    if (!admin) { lastRedirectSource.current = null; return }
    if (lastRedirectSource.current === pathname) return
    if (!canAccessRoute(admin, pathname)) {
      const tabs   = getVisibleTabs(admin)
      const target = tabs[0]?.href ?? '/'
      lastRedirectSource.current = pathname
      router.replace(target)
    } else {
      lastRedirectSource.current = null
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin, pathname])

  // Before mount: render shell visible (matches SSR); overlays are shown
  // only after mount so the initial HTML is consistent.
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
