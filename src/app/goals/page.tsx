'use client'
import { useState, useEffect, useCallback } from 'react'
import { Target, Check, RefreshCw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { useLocale } from '@/lib/LocaleContext'
import {
  GOAL_METRICS, buildPeriod,
  type Timeframe, type GoalTargetMap,
} from '@/lib/goalMetrics'
import { inputStyle, btnPrimary, btnSecondary } from '@/lib/styles'
import type { Dict } from '@/lib/i18n'

const MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']

const GROUPS: Array<{ key: string; labelKey: keyof Dict }> = [
  { key: 'financial',  labelKey: 'goal_group_financial'  },
  { key: 'growth',     labelKey: 'goal_group_growth'      },
  { key: 'conversion', labelKey: 'goal_group_conversion' },
]

export default function GoalsPage() {
  const { t, dir } = useLocale()

  const [timeframe, setTimeframe] = useState<Timeframe>('monthly')
  const [year,    setYear]    = useState(2026)
  const [month,   setMonth]   = useState(1)
  const [quarter, setQuarter] = useState(1)
  const [form,    setForm]    = useState<GoalTargetMap>({})
  const [loading, setLoading] = useState(true)
  const [saving,  setSaving]  = useState(false)
  const [saved,   setSaved]   = useState(false)
  const [ready,   setReady]   = useState(false)

  useEffect(() => {
    const now = new Date()
    setYear(now.getFullYear())
    setMonth(now.getMonth() + 1)
    setQuarter(Math.ceil((now.getMonth() + 1) / 3))
    setReady(true)
  }, [])

  const period = buildPeriod(timeframe, year, month, quarter)

  const periodLabel = (() => {
    if (timeframe === 'monthly')   return `${MONTHS_AR[month - 1]} ${year}`
    if (timeframe === 'quarterly') return `${t(`goal_q${quarter}` as keyof Dict)} ${year}`
    return `${year}`
  })()

  const load = useCallback(async () => {
    if (!ready) return
    setLoading(true); setSaved(false)
    try {
      const res = await fetch(`/api/goals?timeframe=${timeframe}&period=${encodeURIComponent(period)}`)
      if (res.ok) {
        const data = await res.json() as { targets: GoalTargetMap }
        setForm(data.targets)
      }
    } catch {}
    setLoading(false)
  }, [ready, timeframe, period])

  useEffect(() => { load() }, [load])

  async function handleSave() {
    setSaving(true); setSaved(false)
    try {
      await fetch('/api/goals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeframe, period, targets: form }),
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {}
    setSaving(false)
  }

  function handleChange(key: string, raw: string) {
    const val = raw === '' ? 0 : parseFloat(raw)
    if (!isNaN(val) && val >= 0) setForm(prev => ({ ...prev, [key]: val }))
  }

  const sel = { ...inputStyle, width: 'auto', padding: '0.4rem 0.75rem', fontSize: '0.84rem', cursor: 'pointer' }
  const years = Array.from({ length: 5 }, (_, i) => year - 2 + i)

  return (
    <div className="animate-fade-in" dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        title={t('tab_goals')}
        subtitle={periodLabel}
        month={month} year={year}
        onMonthChange={setMonth}
        onYearChange={setYear}
      />

      {/* Timeframe + period selector row */}
      <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {(['monthly','quarterly','annual'] as Timeframe[]).map(tf => (
          <button key={tf} onClick={() => setTimeframe(tf)} style={{
            padding: '0.45rem 1.1rem', borderRadius: '99px', fontSize: '0.84rem', fontWeight: 700,
            cursor: 'pointer', border: '1.5px solid',
            borderColor:     tf === timeframe ? 'var(--accent)' : 'var(--border-default)',
            backgroundColor: tf === timeframe ? 'var(--accent)' : 'var(--bg-surface)',
            color:           tf === timeframe ? 'var(--text-on-volt)' : 'var(--text-secondary)',
            transition: 'all 0.15s',
          }}>
            {t(`goal_tf_${tf}` as keyof Dict)}
          </button>
        ))}

        <div style={{ display: 'flex', gap: '0.4rem', marginInlineStart: 'auto' }}>
          <select value={year} onChange={e => setYear(Number(e.target.value))} style={sel}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          {timeframe === 'monthly' && (
            <select value={month} onChange={e => setMonth(Number(e.target.value))} style={sel}>
              {MONTHS_AR.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
            </select>
          )}
          {timeframe === 'quarterly' && (
            <select value={quarter} onChange={e => setQuarter(Number(e.target.value))} style={sel}>
              {[1,2,3,4].map(q => <option key={q} value={q}>{t(`goal_q${q}` as keyof Dict)}</option>)}
            </select>
          )}
        </div>
      </div>

      {/* Form card */}
      <div style={{
        backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--border-accent)',
        borderRadius: '16px', overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.625rem',
          padding: '1rem 1.375rem', borderBottom: '1px solid var(--border-default)',
        }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '9px',
            backgroundColor: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Target size={15} strokeWidth={2.2} color="var(--text-on-volt)" />
          </div>
          <div>
            <h3 style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.2 }}>
              {t('goal_set_targets')}
            </h3>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>{periodLabel}</p>
          </div>
          {saved && (
            <span style={{ marginInlineStart: 'auto', fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-fg)' }}>
              {t('goal_saved')}
            </span>
          )}
        </div>

        {/* Fields */}
        <div style={{ padding: '1.25rem 1.375rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }} dir={dir}>
          {loading ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              {t('loading')}
            </div>
          ) : (
            <>
              {GROUPS.map(g => {
                const defs = GOAL_METRICS.filter(m => m.group === g.key)
                return (
                  <div key={g.key}>
                    <div style={{
                      fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.08em',
                      textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.625rem',
                    }}>
                      {t(g.labelKey)}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.625rem' }}>
                      {defs.map(def => (
                        <div key={def.key} style={{
                          backgroundColor: 'var(--bg-surface)', borderRadius: '10px',
                          padding: '0.75rem', border: '1px solid var(--border-default)',
                        }}>
                          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: '0.4rem' }}>
                            {def.labelAr}
                            {def.unit === 'pct' && <span style={{ color: 'var(--text-disabled)', marginInlineStart: '0.25rem' }}>%</span>}
                          </label>
                          <input
                            type="number" min={0} step={def.unit === 'pct' ? '0.1' : '1'}
                            value={form[def.key] === 0 ? '' : form[def.key]}
                            onChange={e => handleChange(def.key, e.target.value)}
                            placeholder="0" dir="ltr"
                            style={{ ...inputStyle, fontSize: '0.9rem' }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', paddingTop: '0.25rem' }}>
                <button onClick={handleSave} disabled={saving} style={{
                  ...btnPrimary, opacity: saving ? 0.6 : 1, cursor: saving ? 'not-allowed' : 'pointer',
                }}>
                  {saving
                    ? <><RefreshCw size={15} style={{ animation: 'spin 1s linear infinite' }} /> {t('goal_saving')}</>
                    : <><Check size={15} strokeWidth={2.5} /> {t('goal_save')}</>
                  }
                </button>
                <button onClick={load} disabled={saving} style={btnSecondary}>
                  <RefreshCw size={15} strokeWidth={2} /> {t('reset')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  )
}
