'use client'
/**
 * TargetEditor ââ form for setting monthly metric targets.
 * Used inside Settings ââ Finance section AND as a floating panel
 * that can be opened from the Report page.
 */
import { useState, useEffect, useCallback } from 'react'
import { Target, Check, RefreshCw } from 'lucide-react'
import { METRIC_DEFS, emptyTargetMap, type TargetMap } from '@/lib/targetMetrics'
import { useLocale } from '@/lib/LocaleContext'
import { inputStyle, labelStyle, btnPrimary, btnSecondary } from '@/lib/styles'

interface Props {
  month: number
  year: number
  onSaved?: () => void   // called after a successful save so parent can refetch
}

export default function TargetEditor({ month, year, onSaved }: Props) {
  const { t, dir } = useLocale()
  const [form,     setForm]     = useState<TargetMap>(emptyTargetMap)
  const [loading,  setLoading]  = useState(true)
  const [saving,   setSaving]   = useState(false)
  const [saved,    setSaved]    = useState(false)
  const [error,    setError]    = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/monthly-targets?month=${month}&year=${year}`)
      if (res.ok) {
        const data = await res.json() as { targets: TargetMap }
        setForm(prev => ({ ...prev, ...data.targets }))
      }
    } catch {}
    setLoading(false)
  }, [month, year])

  useEffect(() => { load() }, [load])

  async function handleSave() {
    setSaving(true); setError(''); setSaved(false)
    try {
      const res = await fetch('/api/monthly-targets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, year, targets: form }),
      })
      if (!res.ok) { setError(t('error_save')); return }
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
      onSaved?.()
    } catch { setError(t('error_save')) }
    setSaving(false)
  }

  function handleChange(key: string, raw: string) {
    const val = raw === '' ? 0 : parseFloat(raw)
    if (!isNaN(val) && val >= 0) {
      setForm(prev => ({ ...prev, [key]: val }))
      setSaved(false)
    }
  }

  // Group defs for rendering
  const groups = [
    { key: 'income',  labelKey: 'sec_income'   },
    { key: 'expense', labelKey: 'sec_expenses'  },
    { key: 'players', labelKey: 'kpi_total_players' },
    { key: 'visits',  labelKey: 'sec_visits'    },
  ] as const

  if (loading) {
    return (
      <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
        {t('loading')}
      </div>
    )
  }

  return (
    <div dir={dir}>
      {error && (
        <div style={{
          backgroundColor: 'var(--status-danger-bg)', color: 'var(--status-danger-text)',
          padding: '0.625rem 0.875rem', borderRadius: '8px', marginBottom: '1rem',
          fontSize: '0.84rem',
        }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {groups.map(g => {
          const defs = METRIC_DEFS.filter(d => d.group === g.key)
          return (
            <div key={g.key}>
              {/* Group heading */}
              <div style={{
                fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.08em',
                textTransform: 'uppercase', color: 'var(--text-muted)',
                marginBottom: '0.625rem',
              }}>
                {t(g.labelKey)}
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: '0.625rem',
              }}>
                {defs.map(def => (
                  <div key={def.key} style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderRadius: '10px', padding: '0.75rem',
                    border: '1px solid var(--border-default)',
                  }}>
                    <label style={{ ...labelStyle, marginBottom: '0.4rem' }}>
                      {def.labelAr}
                      {def.isPct && (
                        <span style={{ color: 'var(--text-disabled)', fontWeight: 400, marginInlineStart: '0.3rem' }}>%</span>
                      )}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={def.isPct ? '0.1' : '1'}
                      value={form[def.key] === 0 ? '' : form[def.key]}
                      onChange={e => handleChange(def.key, e.target.value)}
                      placeholder="0"
                      dir="ltr"
                      style={{ ...inputStyle, fontSize: '0.9rem' }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', marginTop: '1.25rem' }}>
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            ...btnPrimary,
            opacity: saving ? 0.6 : 1,
            cursor: saving ? 'not-allowed' : 'pointer',
          }}
        >
          {saving
            ? <><RefreshCw size={15} style={{ animation: 'spin 1s linear infinite' }} /> {t('saving')}</>
            : <><Check size={15} strokeWidth={2.5} /> {t('save')}</>
          }
        </button>

        <button onClick={load} disabled={saving} style={btnSecondary}>
          <RefreshCw size={15} strokeWidth={2} /> {t('reset')}
        </button>

        {saved && (
          <span style={{ fontSize: '0.84rem', color: 'var(--accent)', fontWeight: 600 }}>
            ââ {t('success')}
          </span>
        )}
      </div>

      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  )
}
