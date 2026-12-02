import React from 'react'

export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neon'

/**
 * All badge variants use CSS token pairs that satisfy WCAG AA contrast
 * in both dark and light mode. The lime accent (#AFFE3D) ALWAYS pairs
 * with --text-on-lime (#0A0D09) -- never white.
 */
const styles: Record<BadgeVariant, React.CSSProperties> = {
  /* Neutral chip */
  default: {
    backgroundColor: 'var(--bg-surface)',
    color:           'var(--text-secondary)',
    border:          '1px solid var(--border-default)',
  },
  /* Active / converted -- lime fill, dark text */
  neon: {
    backgroundColor: 'var(--accent)',
    color:           'var(--text-on-lime)',   /* #0A0D09 -- NEVER white on lime */
  },
  /* Positive / success -- emerald fill, white text */
  success: {
    backgroundColor: 'var(--secondary)',
    color:           'var(--text-on-emerald)', /* white on emerald ✓ */
  },
  /* Pending / caution -- lime-tinted surface, dark text */
  warning: {
    backgroundColor: 'var(--accent-subtle)',
    color:           'var(--accent)',          /* lime text on dark surface ✓ */
    border:          '1px solid var(--accent-border)',
  },
  /* Destructive / error -- red surface */
  danger: {
    backgroundColor: 'var(--status-danger-bg)',
    color:           'var(--status-danger-text)',
  },
  /* Informational */
  info: {
    backgroundColor: 'var(--status-info-bg)',
    color:           'var(--status-info-text)',
  },
}

export function Badge({
  children,
  variant = 'default',
}: {
  children: React.ReactNode
  variant?: BadgeVariant
}) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '0.2rem 0.65rem', borderRadius: '99px',
      fontSize: '0.72rem', fontWeight: 700,
      letterSpacing: '0.02em', whiteSpace: 'nowrap',
      ...styles[variant],
    }}>
      {children}
    </span>
  )
}
