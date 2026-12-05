'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import LangToggle from '@/components/LangToggle'
import { useAuth } from '@/lib/AuthContext'
import { useLocale } from '@/lib/LocaleContext'
import { getVisibleTabs } from '@/lib/permissions'

export default function BottomNav() {
  const pathname = usePathname()
  const { admin } = useAuth()
  const { t, dir } = useLocale()
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const visibleTabs = mounted ? getVisibleTabs(admin) : []

  return (
    <nav
      className="bottom-nav"
      dir={dir}
      aria-label={t('nav_group_main')}
      style={{
        position: 'fixed', bottom: 0, right: 0, left: 0,
        height: 'var(--bottom-nav-h)',
        backgroundColor: 'var(--bg-card)',
        borderTop: '1px solid var(--border-default)',
        zIndex: 50,
        paddingBottom: 'env(safe-area-inset-bottom)',
        overflowX: 'auto', overflowY: 'hidden',
        WebkitOverflowScrolling: 'touch',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        display: 'flex', alignItems: 'stretch',
      }}
    >
      <style>{`nav[aria-label="${t('nav_group_main')}"]::-webkit-scrollbar { display: none; }`}</style>

      <div style={{
        display: 'flex', alignItems: 'stretch',
        minWidth: 'max-content', width: '100%',
      }}>
        {visibleTabs.map(tab => {
          const active = pathname === tab.href
          return (
            <Link
              key={tab.href} href={tab.href}
              aria-current={active ? 'page' : undefined}
              style={{
                flex: '1 0 60px',
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                gap: '3px', padding: '0.375rem 0.25rem',
                textDecoration: 'none',
                WebkitTapHighlightColor: 'transparent',
                position: 'relative', minWidth: 0,
              }}
            >
              {/* Lime accent bar at top — small indicator, not a fill */}
              {active && (
                <span style={{
                  position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
                  width: '24px', height: '3px', borderRadius: '0 0 4px 4px',
                  backgroundColor: 'var(--accent)',
                }} />
              )}
              {/* Icon pill — emerald when active, transparent when not */}
              <div style={{
                width: '34px', height: '28px', borderRadius: '8px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backgroundColor: active ? 'var(--secondary)' : 'transparent',
              }}>
                <tab.Icon
                  size={18}
                  strokeWidth={active ? 2.4 : 1.8}
                  color={active ? '#FFFFFF' : 'var(--text-muted)'}
                />
              </div>
              {/* Label */}
              <span style={{
                fontSize: '10px', fontWeight: active ? 800 : 500,
                color: active ? 'var(--accent-fg)' : 'var(--text-muted)',
                whiteSpace: 'nowrap', overflow: 'hidden',
                textOverflow: 'ellipsis', maxWidth: '60px',
              }}>
                {t(tab.shortKey)}
              </span>
            </Link>
          )
        })}

        {/* Theme toggle tile */}
        <div style={{
          flex: '1 0 60px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '0.25rem',
        }}>
          <ThemeToggle variant="nav" />
        </div>

        {/* Lang toggle tile */}
        <div style={{
          flex: '1 0 60px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '0.25rem',
        }}>
          <LangToggle variant="nav" />
        </div>
      </div>
    </nav>
  )
}
