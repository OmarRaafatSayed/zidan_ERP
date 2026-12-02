'use client'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/lib/ThemeContext'
import { useLocale } from '@/lib/LocaleContext'

export default function ThemeToggle({ variant = 'sidebar' }: { variant?: 'sidebar' | 'nav' }) {
  const { theme, toggleTheme } = useTheme()
  const { t } = useLocale()
  const isLight = theme === 'light'

  if (variant === 'nav') {
    return (
      <button
        onClick={toggleTheme}
        aria-label={isLight ? t('theme_to_dark') : t('theme_to_light')}
        style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.375rem',
          padding: '0.875rem 0.5rem', borderRadius: '14px',
          border: 'none', cursor: 'pointer',
          backgroundColor: 'var(--bg-surface)',
          minHeight: '44px', width: '100%',
          fontFamily: 'inherit',
        }}
        onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface-hover)')}
        onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface)')}
      >
        {isLight
          ? <Moon size={22} strokeWidth={1.8} color="var(--accent)" />
          : <Sun  size={22} strokeWidth={1.8} color="var(--text-secondary)" />
        }
        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
          {isLight ? t('theme_dark_short') : t('theme_light_short')}
        </span>
      </button>
    )
  }

  /* ââââ Sidebar pill ââââ */
  return (
    <button
      onClick={toggleTheme}
      aria-label={isLight ? t('theme_to_dark') : t('theme_to_light')}
      style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        width: '100%', padding: '0.5rem 0.75rem',
        borderRadius: '10px',
        border: '1.5px solid var(--border-default)',
        backgroundColor: 'var(--bg-surface)',
        cursor: 'pointer', minHeight: '40px',
        fontFamily: 'inherit',
      }}
      onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface-hover)')}
      onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface)')}
    >
      {/* Toggle track */}
      <div style={{
        position: 'relative', width: '32px', height: '18px',
        borderRadius: '99px',
        backgroundColor: isLight ? 'var(--accent)' : 'var(--border-strong)',
        flexShrink: 0,
      }}>
        <div style={{
          position: 'absolute', top: '2px',
          right: isLight ? '2px' : '14px',
          width: '14px', height: '14px', borderRadius: '99px',
          backgroundColor: 'var(--bg-card)',
          transition: 'right 0.2s cubic-bezier(0.4,0,0.2,1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {isLight
            ? <Sun  size={8} strokeWidth={2.5} color="var(--accent)" />
            : <Moon size={8} strokeWidth={2.5} color="var(--text-muted)" />
          }
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
          {isLight ? t('theme_light') : t('theme_dark')}
        </p>
        <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '1px' }}>
          {isLight ? t('theme_to_dark') : t('theme_to_light')}
        </p>
      </div>
      {isLight
        ? <Moon size={14} strokeWidth={2} color="var(--accent)"         style={{ flexShrink: 0 }} />
        : <Sun  size={14} strokeWidth={2} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
      }
    </button>
  )
}
