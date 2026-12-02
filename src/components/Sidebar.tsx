'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import ThemeToggle from '@/components/ThemeToggle'
import LangToggle from '@/components/LangToggle'
import { useAuth } from '@/lib/AuthContext'
import { useLocale } from '@/lib/LocaleContext'
import { getGroupedVisibleTabs } from '@/lib/permissions'
import type { Dict } from '@/lib/i18n'

function DrawerContents({ onLinkClick }: { onLinkClick?: () => void }) {
  const pathname = usePathname()
  const { admin } = useAuth()
  const { t, dir } = useLocale()
  const [year, setYear] = useState(0)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setYear(new Date().getFullYear()) }, [])
  useEffect(() => { setMounted(true) }, [])

  // Defer auth-dependent nav to after mount so SSR and first client
  // render both see an empty nav ââ eliminating the hydration mismatch.
  const navGroups = mounted ? getGroupedVisibleTabs(admin) : []

  return (
    <>
      {/* ââââ Brand ââââ */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '0.75rem',
        padding: '1.125rem 1.25rem',
        borderBottom: '1px solid var(--border-default)',
        flexShrink: 0,
      }}>
        <div style={{
          width: '36px', height: '36px', borderRadius: '10px',
          backgroundColor: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        }}>
          <span style={{ color: 'var(--text-on-volt)', fontWeight: 900, fontSize: '0.95rem' }}>Z</span>
        </div>
        <div>
          <div style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: '0.9rem', lineHeight: 1.2 }}>
            {t('brand_name')}
          </div>
          <div style={{ color: 'var(--neon-text)', fontSize: '0.65rem', fontWeight: 600, marginTop: '1px' }}>
            {t('brand_tagline')}
          </div>
        </div>
      </div>

      {/* ââââ Nav groups ââââ */}
      <nav
        style={{
          flex: 1, padding: '0.5rem 0.625rem', overflowY: 'auto',
          display: 'flex', flexDirection: 'column', gap: '0.25rem',
        }}
        dir={dir}
      >
        {navGroups.map((group, gi) => (
          <div key={gi} style={{ marginBottom: '0.5rem' }}>
            <div style={{
              fontSize: '0.62rem', fontWeight: 800,
              letterSpacing: '0.09em', textTransform: 'uppercase',
              color: 'var(--text-disabled)',
              padding: '0.5rem 0.875rem 0.3rem',
            }}>
              {t(group.groupKey as keyof Dict)}
            </div>

            {group.tabs.map(tab => {
              const active = pathname === tab.href
              return (
                <Link
                  key={tab.href} href={tab.href} onClick={onLinkClick}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem',
                    padding: '0.6rem 0.875rem', borderRadius: '10px',
                    fontSize: '0.875rem', fontWeight: active ? 700 : 500,
                    textDecoration: 'none', minHeight: '44px',
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? 'var(--text-on-volt)' : 'var(--text-muted)',
                    position: 'relative',
                    transition: 'background-color 0.12s, color 0.12s',
                  }}
                  onMouseEnter={e => {
                    if (!active) {
                      (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-surface-hover)'
                      ;(e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'
                    }
                  }}
                  onMouseLeave={e => {
                    if (!active) {
                      ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
                      ;(e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'
                    }
                  }}
                >
                  {active && (
                    <span style={{
                      position: 'absolute',
                      right: dir === 'rtl' ? 0 : 'auto',
                      left:  dir === 'ltr' ? 0 : 'auto',
                      top: '50%', transform: 'translateY(-50%)',
                      width: '3px', height: '55%', borderRadius: '99px',
                      backgroundColor: 'var(--neon)',
                    }} />
                  )}
                  <tab.Icon size={17} strokeWidth={active ? 2.2 : 1.8} />
                  <span>{t(tab.labelKey)}</span>
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {/* ââââ Footer ââââ */}
      <div style={{
        padding: '0.75rem 0.875rem',
        borderTop: '1px solid var(--border-default)',
        display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0,
      }}>
        <ThemeToggle variant="sidebar" />
        <LangToggle variant="sidebar" />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{
            width: '28px', height: '28px', borderRadius: '99px',
            backgroundColor: 'var(--bg-surface)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', fontWeight: 700 }}>
              {admin?.displayName?.[0]?.toUpperCase() ?? 'A'}
            </span>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', fontWeight: 600 }}>
              {admin?.displayName || 'Admin'}
            </div>
            <div style={{ color: 'var(--text-disabled)', fontSize: '0.65rem' }}>
              {year > 0 ? `Â© ${year} ${t('brand_name')}` : `Â© ${t('brand_name')}`}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export function MobileTopBar({ onOpen }: { onOpen: () => void }) {
  const { t } = useLocale()
  return (
    <div className="mobile-topbar" dir="rtl">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <div style={{
          width: '30px', height: '30px', borderRadius: '8px',
          backgroundColor: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ color: 'var(--text-on-volt)', fontWeight: 900, fontSize: '0.85rem' }}>Z</span>
        </div>
        <span style={{ color: 'var(--text-primary)', fontWeight: 800, fontSize: '0.9rem' }}>{t('brand_name')}</span>
      </div>
      <button
        onClick={onOpen}
        className="tap-target"
        aria-label={t('nav_group_main')}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', borderRadius: '8px' }}
      >
        <Menu size={22} strokeWidth={2} />
      </button>
    </div>
  )
}

export default function Sidebar() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const { dir } = useLocale()

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <>
      <MobileTopBar onOpen={() => setOpen(true)} />
      <div
        className={`sidebar-backdrop${open ? ' open' : ''}`}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`sidebar-drawer${open ? ' open' : ''}`}
        dir={dir}
        aria-label="Ø§ÙÙØ§Ø¦Ùâ¦Ø© Ø§ÙØ±Ø¦ÙØ³ÙØ©"
      >
        <button
          onClick={() => setOpen(false)}
          className="tap-target"
          aria-label="Ø¥ØºÙØ§Ù Ø§ÙÙØ§Ø¦Ùâ¦Ø©"
          style={{
            position: 'absolute', left: '0.75rem', top: '0.75rem',
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', borderRadius: '8px', display: 'flex',
          }}
        >
          <span className="lg-hidden"><X size={18} strokeWidth={2} /></span>
        </button>
        <DrawerContents onLinkClick={() => setOpen(false)} />
      </aside>
    </>
  )
}
