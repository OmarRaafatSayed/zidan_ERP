'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import BottomNav from '@/components/BottomNav'
import { useAuth } from '@/lib/AuthContext'
import { useLocale } from '@/lib/LocaleContext'
import { canAccessRoute, getVisibleTabs } from '@/lib/permissions'

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { admin } = useAuth()
  const { t, dir } = useLocale()
  const pathname = usePathname()
  const router   = useRouter()

  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const redirectedRef = useRef<string>('')

  useEffect(() => {
    if (!admin) { redirectedRef.current = ''; return }
    const key = `${admin.id}:${pathname}`
    if (redirectedRef.current === key) return
    if (!canAccessRoute(admin, pathname)) {
      const tabs   = getVisibleTabs(admin)
      const target = tabs[0]?.href ?? '/'
      if (target === pathname) { redirectedRef.current = key; return }
      redirectedRef.current = key
      router.replace(target)
    } else {
      redirectedRef.current = key
    }
  }, [admin, pathname, router])

  const showAccessVeil = mounted && !!admin && !canAccessRoute(admin, pathname)

  return (
    <>
      <div className="page-shell" suppressHydrationWarning>
        <Sidebar />
        <main className="main-content">
          <div className="main-inner">
            {children}
          </div>
        </main>
        <BottomNav />
      </div>

      {showAccessVeil && (
        <div style={{ ...overlay, backdropFilter: 'blur(4px)' }} dir={dir}>
          <div style={{
            fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600,
            backgroundColor: 'var(--bg-card)', padding: '1.5rem 2rem',
            borderRadius: 12, border: '1px solid var(--border-default)',
            textAlign: 'center',
          }}>
            {t('access_denied')} ââ {t('access_redirecting')}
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
