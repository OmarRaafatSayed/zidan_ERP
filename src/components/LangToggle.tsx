'use client'
/**
 * LangToggle ââ one-click AR ââ EN switcher.
 * variant="sidebar"  ââ pill in sidebar footer (matches ThemeToggle style)
 * variant="nav"      ââ compact tile in mobile bottom nav / more sheet
 * variant="inline"   ââ small badge button for header / quick-controls
 */
import { useLocale } from '@/lib/LocaleContext'

export default function LangToggle({
  variant = 'sidebar',
}: {
  variant?: 'sidebar' | 'nav' | 'inline'
}) {
  const { locale, toggleLocale, t } = useLocale()
  const isAr = locale === 'ar'

  if (variant === 'inline') {
    return (
      <button
        onClick={toggleLocale}
        title={t('lang_label')}
        aria-label={t('lang_label')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '32px',
          padding: '0 0.75rem',
          borderRadius: '8px',
          border: '1.5px solid var(--border-strong)',
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          fontSize: '0.78rem',
          fontWeight: 700,
          letterSpacing: '0.03em',
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          transition: 'background-color 0.12s',
          fontFamily: 'inherit',
        }}
        onMouseEnter={e =>
          ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface-hover)')
        }
        onMouseLeave={e =>
          ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface)')
        }
      >
        {isAr ? 'EN' : 'Ø¹Ø±Ø¨Ù'}
      </button>
    )
  }

  if (variant === 'nav') {
    return (
      <button
        onClick={toggleLocale}
        aria-label={t('lang_label')}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.375rem',
          padding: '0.875rem 0.5rem',
          borderRadius: '14px',
          border: 'none',
          cursor: 'pointer',
          backgroundColor: 'var(--bg-surface)',
          minHeight: '44px',
          width: '100%',
          fontFamily: 'inherit',
        }}
        onMouseEnter={e =>
          ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface-hover)')
        }
        onMouseLeave={e =>
          ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface)')
        }
      >
        <span style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--accent)', lineHeight: 1 }}>
          {isAr ? 'EN' : 'Ø¹'}
        </span>
        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
          {isAr ? t('lang_en') : t('lang_ar')}
        </span>
      </button>
    )
  }

  /* ââââ Sidebar pill (default) ââââ */
  return (
    <button
      onClick={toggleLocale}
      aria-label={t('lang_label')}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        width: '100%',
        padding: '0.5rem 0.75rem',
        borderRadius: '10px',
        border: '1.5px solid var(--border-default)',
        backgroundColor: 'var(--bg-surface)',
        cursor: 'pointer',
        minHeight: '40px',
        textAlign: locale === 'ar' ? 'right' : 'left',
        fontFamily: 'inherit',
      }}
      onMouseEnter={e =>
        ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface-hover)')
      }
      onMouseLeave={e =>
        ((e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--bg-surface)')
      }
    >
      {/* Globe / language badge */}
      <div style={{
        width: '28px',
        height: '18px',
        borderRadius: '4px',
        backgroundColor: 'var(--accent)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        fontSize: '0.6rem',
        fontWeight: 900,
        color: 'var(--text-on-volt)',
        letterSpacing: '0.02em',
      }}>
        {isAr ? 'EN' : 'Ø¹Ø±'}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
          {t('lang_label')}
        </p>
        <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '1px' }}>
          {isAr ? 'Ø§ÙØªØ¨Ø¯ÙÙ ÙÙØ¥ÙØ¬ÙÙØ²ÙØ©' : 'Switch to Arabic'}
        </p>
      </div>
    </button>
  )
}
