'use client'
/**
 * TargetsVsActual ââ comparison panel used in the Monthly Report page.
 *
 * Shows:
 *  - Target vs. Actual bar chart (pure CSS, no external lib)
 *  - Comparison table: Target | Actual | Variance | Achievement %
 *  - Status badge: exceeded / on-target / below / no-target
 *
 * Receives pre-computed AchievementRow[] from targetMetrics.ts so this
 * component is purely presentational ââ no business logic inside.
 */
import type { Dict } from '@/lib/i18n'
import { Target } from 'lucide-react'
import type { AchievementRow, AchievementStatus } from '@/lib/targetMetrics'
import { useLocale } from '@/lib/LocaleContext'

// ââââââ Status colours (all CSS tokens) ââââââââââââââââââââââââââââââââââââââââââââââ
const STATUS_COLORS: Record<AchievementStatus, { bg: string; text: string; border: string }> = {
  above:     { bg: 'var(--status-success-bg)',   text: 'var(--status-success-text)', border: 'var(--accent-border)' },
  on:        { bg: 'var(--accent-subtle)',        text: 'var(--accent)',              border: 'var(--accent-border)' },
  below:     { bg: 'var(--status-danger-bg)',     text: 'var(--status-danger-text)',  border: 'var(--neon-border)'   },
  no_target: { bg: 'var(--bg-surface)',           text: 'var(--text-disabled)',       border: 'var(--border-default)'},
}

function statusLabel(status: AchievementStatus, kind: 'income' | 'expense', t: (k: keyof Dict) => string): string {
  if (status === 'no_target') return t('target_no_target')
  if (kind === 'expense') {
    if (status === 'above') return t('target_within_budget')
    if (status === 'on')    return t('target_near_budget')
    return t('target_over_budget')
  }
  if (status === 'above') return t('target_exceeded')
  if (status === 'on')    return t('target_on_target')
  return t('target_below')
}

function StatusBadge({ status, kind, t }: { status: AchievementStatus; kind: 'income' | 'expense'; t: (k: keyof Dict) => string }) {
  const c = STATUS_COLORS[status]
  return (
    <span style={{
      fontSize: '0.68rem', fontWeight: 700, whiteSpace: 'nowrap',
      padding: '2px 7px', borderRadius: '99px',
      backgroundColor: c.bg, color: c.text, border: `1px solid ${c.border}`,
    }}>
      {statusLabel(status, kind, t)}
    </span>
  )
}

// ââââââ Bar chart row ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
function BarRow({ row, maxVal, fmt, currency }: {
  row: AchievementRow
  maxVal: number
  fmt: (n: number) => string
  currency: string
}) {
  const { t } = useLocale()
  const actualPct  = maxVal > 0 ? Math.min((row.actual  / maxVal) * 100, 100) : 0
  const targetPct  = maxVal > 0 ? Math.min(((row.target ?? 0) / maxVal) * 100, 100) : 0
  const c = STATUS_COLORS[row.status]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
      {/* Label + badges */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          {row.def.labelAr}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
          {row.achievementPct !== null && (
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: c.text, fontVariantNumeric: 'tabular-nums' }}>
              {row.achievementPct.toFixed(0)}%
            </span>
          )}
          <StatusBadge status={row.status} kind={row.def.kind} t={t} />
        </div>
      </div>

      {/* Bars */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
        {/* Actual bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', width: '44px', textAlign: 'end', flexShrink: 0 }}>
            {t('target_actual')}
          </span>
          <div style={{ flex: 1, backgroundColor: 'var(--progress-track)', borderRadius: '99px', height: '8px', overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: '99px',
              backgroundColor: row.status === 'below' ? 'var(--neon-text)' : 'var(--accent)',
              width: `${actualPct}%`,
              transition: 'width 0.5s ease',
            }} />
          </div>
          <span style={{ fontSize: '0.68rem', color: 'var(--text-primary)', fontWeight: 700, fontVariantNumeric: 'tabular-nums', width: '64px', textAlign: 'start', flexShrink: 0 }}>
            {fmt(row.actual)}{row.def.isPct ? '%' : ` ${currency}`}
          </span>
        </div>

        {/* Target bar */}
        {row.target !== null && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)', width: '44px', textAlign: 'end', flexShrink: 0 }}>
              {t('target_target')}
            </span>
            <div style={{ flex: 1, backgroundColor: 'var(--progress-track)', borderRadius: '99px', height: '8px', overflow: 'hidden' }}>
              <div style={{
                height: '100%', borderRadius: '99px',
                backgroundColor: 'var(--border-strong)',
                width: `${targetPct}%`,
                transition: 'width 0.5s ease',
              }} />
            </div>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, fontVariantNumeric: 'tabular-nums', width: '64px', textAlign: 'start', flexShrink: 0 }}>
              {fmt(row.target)}{row.def.isPct ? '%' : ` ${currency}`}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

// ââââââ Comparison table ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
function ComparisonTable({ rows, fmt, currency }: {
  rows: AchievementRow[]
  fmt: (n: number) => string
  currency: string
}) {
  const { t, dir } = useLocale()

  return (
    <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', direction: dir }}>
        <thead>
          <tr>
            {[
              t('target_metric'),
              t('target_target'),
              t('target_actual'),
              t('target_variance'),
              t('target_pct'),
              t('target_status'),
            ].map(h => (
              <th key={h} style={{
                padding: '0.5rem 0.75rem',
                borderBottom: '1.5px solid var(--border-default)',
                fontWeight: 700, fontSize: '0.7rem', letterSpacing: '0.05em',
                textTransform: 'uppercase', color: 'var(--text-muted)',
                textAlign: dir === 'rtl' ? 'right' : 'left',
                whiteSpace: 'nowrap',
              }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const c = STATUS_COLORS[row.status]
            const hasTarget = row.target !== null
            const varColor = row.variance === null ? 'var(--text-muted)'
              : row.def.kind === 'income'
                ? (row.variance >= 0 ? 'var(--accent)' : 'var(--status-danger-text)')
                : (row.variance <= 0 ? 'var(--accent)' : 'var(--status-danger-text)')

            return (
              <tr key={row.def.key} style={{
                backgroundColor: i % 2 === 0 ? 'transparent' : 'var(--bg-surface-2)',
              }}>
                <td style={{ padding: '0.55rem 0.75rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                  {row.def.labelAr}
                </td>
                <td style={{ padding: '0.55rem 0.75rem', color: 'var(--text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                  {hasTarget
                    ? `${fmt(row.target!)}${row.def.isPct ? '%' : ' ' + currency}`
                    : <span style={{ color: 'var(--text-disabled)' }}>ââ</span>}
                </td>
                <td style={{ padding: '0.55rem 0.75rem', color: 'var(--text-primary)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {row.def.isPct ? `${row.actual}%` : `${fmt(row.actual)} ${currency}`}
                </td>
                <td style={{ padding: '0.55rem 0.75rem', color: varColor, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {row.variance !== null
                    ? `${row.variance >= 0 ? '+' : ''}${row.def.isPct ? row.variance.toFixed(1) + '%' : fmt(row.variance) + ' ' + currency}`
                    : <span style={{ color: 'var(--text-disabled)' }}>ââ</span>}
                </td>
                <td style={{ padding: '0.55rem 0.75rem', color: c.text, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  {row.achievementPct !== null ? `${row.achievementPct.toFixed(1)}%` : 'ââ'}
                </td>
                <td style={{ padding: '0.55rem 0.75rem' }}>
                  <StatusBadge status={row.status} kind={row.def.kind} t={t} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ââââââ Main exported component ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
interface Props {
  rows: AchievementRow[]
  currency?: string
}

export default function TargetsVsActual({ rows, currency = 'Ø¬.Ùâ¦' }: Props) {
  const { t, dir } = useLocale()

  const withTarget = rows.filter(r => r.target !== null)
  const fmt = (n: number) => Math.abs(n).toLocaleString()

  if (withTarget.length === 0) {
    return (
      <div style={{
        backgroundColor: 'var(--bg-surface)', borderRadius: '14px',
        padding: '2rem 1.5rem', textAlign: 'center',
        border: '1px solid var(--border-default)',
      }}>
        <Target size={32} strokeWidth={1.5} style={{ color: 'var(--text-disabled)', margin: '0 auto 0.75rem', display: 'block' }} />
        <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
          {t('target_no_targets_set')}
        </p>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          {t('target_set_hint')}
        </p>
      </div>
    )
  }

  // Max value for chart scaling
  const maxVal = Math.max(
    ...withTarget.flatMap(r => [r.actual, r.target ?? 0])
  ) * 1.05

  // Split into groups for chart
  const incomeRows  = withTarget.filter(r => r.def.group === 'income')
  const expenseRows = withTarget.filter(r => r.def.group === 'expense')
  const otherRows   = withTarget.filter(r => !['income', 'expense'].includes(r.def.group))

  const GROUP_LABELS: Record<string, string> = {
    income:  t('sec_income'),
    expense: t('sec_expenses'),
    players: t('kpi_total_players'),
    visits:  t('sec_visits'),
  }

  // Build ordered groups
  const groups: { label: string; rows: AchievementRow[] }[] = []
  if (incomeRows.length)  groups.push({ label: GROUP_LABELS['income'],  rows: incomeRows  })
  if (expenseRows.length) groups.push({ label: GROUP_LABELS['expense'], rows: expenseRows })
  if (otherRows.length) {
    const pRows = otherRows.filter(r => r.def.group === 'players')
    const vRows = otherRows.filter(r => r.def.group === 'visits')
    if (pRows.length) groups.push({ label: GROUP_LABELS['players'], rows: pRows })
    if (vRows.length) groups.push({ label: GROUP_LABELS['visits'],  rows: vRows  })
  }

  return (
    <div dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* ââââ Chart section ââââ */}
      <div style={{
        backgroundColor: 'var(--bg-card)', borderRadius: '16px',
        border: '1.5px solid var(--border-accent)', overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.625rem',
          padding: '1rem 1.375rem', borderBottom: '1px solid var(--border-default)',
        }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '9px',
            backgroundColor: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <Target size={15} strokeWidth={2.2} color="var(--text-on-volt)" />
          </div>
          <h3 style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
            {t('target_vs_actual_title')}
          </h3>
          {/* Legend */}
          <div style={{ marginInlineStart: 'auto', display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
            <LegendDot color="var(--accent)"        label={t('target_actual')} />
            <LegendDot color="var(--border-strong)" label={t('target_target')} />
          </div>
        </div>

        {/* Bar groups */}
        <div style={{ padding: '1.25rem 1.375rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {groups.map(g => (
            <div key={g.label}>
              <p style={{
                fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.08em',
                textTransform: 'uppercase', color: 'var(--text-disabled)',
                marginBottom: '0.75rem',
              }}>
                {g.label}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {g.rows.map(row => (
                  <BarRow key={row.def.key} row={row} maxVal={maxVal} fmt={fmt} currency={currency} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ââââ Detail table ââââ */}
      <div style={{
        backgroundColor: 'var(--bg-card)', borderRadius: '16px',
        border: '1px solid var(--border-default)', overflow: 'hidden',
      }}>
        <div style={{
          padding: '0.875rem 1.375rem', borderBottom: '1px solid var(--border-default)',
          display: 'flex', alignItems: 'center', gap: '0.5rem',
        }}>
          <span style={{
            display: 'block', width: '3px', height: '14px',
            borderRadius: '99px', backgroundColor: 'var(--accent)', flexShrink: 0,
          }} />
          <h4 style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {t('target_detail_table')}
          </h4>
        </div>
        <ComparisonTable rows={withTarget} fmt={fmt} currency={currency} />
      </div>

    </div>
  )
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
      <span style={{ width: '8px', height: '8px', borderRadius: '99px', backgroundColor: color, flexShrink: 0 }} />
      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>{label}</span>
    </div>
  )
}
