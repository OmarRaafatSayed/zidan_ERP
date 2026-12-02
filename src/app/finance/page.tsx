'use client'
import { useState, useEffect, useCallback } from 'react'
import { Wallet, TrendingDown, PlusCircle, ShoppingBag, Target, Trash2, Info, RefreshCw, ChevronDown, ChevronUp, Settings2, Check } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import StatCard from '@/components/StatCard'
import PageHeader from '@/components/PageHeader'
import { inputStyle, labelStyle, btnPrimary, btnNeon, btnSecondary, calloutInfo } from '@/lib/styles'
import ExportButtons from '@/components/ExportButtons'
import TargetEditor from '@/components/TargetEditor'
import TargetsVsActual from '@/components/TargetsVsActual'
import { fmt, fmtDate } from '@/lib/export'
import type { CsvSheet, PdfOptions } from '@/lib/export'
import { useLocale } from '@/lib/LocaleContext'
import type { MonthlyReport } from '@/lib/reportMetrics'
import { computeAchievements, type TargetMap } from '@/lib/targetMetrics'
import { loadSettings, saveSettings, type SystemSettings } from '@/lib/systemSettings'

// ââââ Types ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
interface ExpenseItem {
  id:          number
  name:        string
  percentage:  number | null
  fixedAmount: number | null
  notes:       string | null
}

interface SideItem  { id: number; description: string; amount: number; date: string }

type Tab = 'expenses' | 'side' | 'goals' | 'config'

// ââââ Helpers ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
function resolveAmount(e: ExpenseItem, subIncome: number): number {
  if (e.percentage != null) return (subIncome * e.percentage) / 100
  return e.fixedAmount ?? 0
}

// ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
export default function FinancePage() {
  const { t, dir, monthName } = useLocale()

  const [month, setMonth] = useState(1)
  const [year,  setYear]  = useState(2025)
  const [ready, setReady] = useState(false)
  const [expenses,  setExpenses]  = useState<ExpenseItem[]>([])
  const [sideItems, setSideItems] = useState<SideItem[]>([])
  const [sideTotal, setSideTotal] = useState(0)
  const [subIncome, setSubIncome] = useState(0)
  const [loading,   setLoading]   = useState(false)
  const [tab,       setTab]       = useState<Tab>('expenses')

  // Goals tab state
  const [report,       setReport]       = useState<MonthlyReport | null>(null)
  const [reportLoading,setReportLoading]= useState(false)
  const [targets,      setTargets]      = useState<TargetMap>({})
  const [showEditor,   setShowEditor]   = useState(true)
  const [resetting,    setResetting]    = useState(false)

  // Config tab state
  const [settings,      setSettings]      = useState<SystemSettings>(loadSettings)
  const [configSaved,   setConfigSaved]   = useState(false)

  function updateConfig<K extends keyof SystemSettings>(key: K, val: SystemSettings[K]) {
    setSettings(s => ({ ...s, [key]: val }))
    setConfigSaved(false)
  }
  function saveConfig() {
    saveSettings(settings)
    setConfigSaved(true)
    setTimeout(() => setConfigSaved(false), 2500)
  }

  const [expForm,      setExpForm]      = useState({ name: '', fixedAmount: '', notes: '' })
  const [showExpNotes, setShowExpNotes] = useState(false)
  const [sideForm,     setSideForm]     = useState({ description: '', amount: '', date: '' })

  // ââââ Bootstrap ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  useEffect(() => {
    const d = new Date()
    setMonth(d.getMonth() + 1)
    setYear(d.getFullYear())
    setReady(true)
  }, [])

  useEffect(() => { if (ready) loadAll(month, year) }, [ready, month, year]) // eslint-disable-line react-hooks/exhaustive-deps

  function loadAll(m: number, y: number) {
    fetch(`/api/expenses?month=${m}&year=${y}`)
      .then(r => r.json()).then(setExpenses)
    fetch(`/api/side-income?month=${m}&year=${y}`)
      .then(r => r.json())
      .then((d: { items: SideItem[]; total: number }) => { setSideItems(d.items); setSideTotal(d.total) })
    fetch(`/api/stats?month=${m}&year=${y}`)
      .then(r => r.json())
      .then(d => setSubIncome(d.subscriptionIncome ?? 0))
  }

  // ââââ Goals tab data loaders ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  const loadReport = useCallback(async (m: number, y: number) => {
    setReportLoading(true)
    try {
      const res = await fetch(`/api/stats?month=${m}&year=${y}`)
      if (res.ok) {
        const d = await res.json()
        setReport(d.report ?? null)
      }
    } catch {}
    setReportLoading(false)
  }, [])

  const loadTargets = useCallback(async (m: number, y: number) => {
    try {
      const res = await fetch(`/api/monthly-targets?month=${m}&year=${y}`)
      if (res.ok) {
        const d = await res.json()
        setTargets(d.targets ?? {})
      }
    } catch {}
  }, [])

  // Load report + targets when switching to goals tab or month/year changes
  useEffect(() => {
    if (!ready || tab !== 'goals') return
    loadReport(month, year)
    loadTargets(month, year)
  }, [ready, tab, month, year, loadReport, loadTargets])

  async function addExpense(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name:        expForm.name,
        fixedAmount: expForm.fixedAmount,
        notes:       expForm.notes || null,
        percentage:  null,
        isCore:      true,
        month,
        year,
      }),
    })
    setExpForm({ name: '', fixedAmount: '', notes: '' })
    setShowExpNotes(false)
    setLoading(false)
    loadAll(month, year)
  }

  async function addSide(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    await fetch('/api/side-income', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...sideForm, month, year }),
    })
    setSideForm({ description: '', amount: '', date: '' })
    setLoading(false)
    loadAll(month, year)
  }

  async function delExpense(id: number) {
    await fetch(`/api/expenses?id=${id}`, { method: 'DELETE' })
    loadAll(month, year)
  }

  async function delSide(id: number) {
    await fetch(`/api/side-income?id=${id}`, { method: 'DELETE' })
    loadAll(month, year)
  }

  async function resetMonthTargets() {
    if (!confirm(t('target_reset_confirm'))) return
    setResetting(true)
    await fetch(`/api/monthly-targets?month=${month}&year=${year}`, { method: 'DELETE' })
    await loadTargets(month, year)
    setResetting(false)
  }

  // ââââ Derived values ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  const totalExpenses = expenses.reduce((s, e) => s + resolveAmount(e, subIncome), 0)

  const tabs: { key: Tab; labelKey: string; icon: typeof Wallet }[] = [
    { key: 'expenses', labelKey: 'finance_tab_expenses', icon: TrendingDown },
    { key: 'side',     labelKey: 'finance_tab_side',     icon: ShoppingBag  },
    { key: 'goals',    labelKey: 'finance_tab_goals',    icon: Target       },
    { key: 'config',   labelKey: 'finance_tab_config',   icon: Settings2    },
  ]

  // Check if any target has been set (non-zero)
  const hasTargets = Object.values(targets).some(v => v > 0)

  // ââââ Export builders ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  function buildCSV(): { sheets: CsvSheet[]; filename: string } {
    return {
      sheets: [
        {
          name: t('finance_tab_expenses'),
          headers: [t('report_item'), t('report_amount'), 'Ùâ¦ÙØ§Ø­Ø¸Ø§Øª'],
          rows: expenses.map(e => [
            e.name,
            fmt(resolveAmount(e, subIncome)),
            e.notes ?? '',
          ]),
        } as CsvSheet,
        {
          name: 'Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ¬Ø§ÙØ¨ÙØ©',
          headers: ['Ø§ÙÙØµÙ', 'Ø§ÙÙâ¦Ø¨ÙØº (Ø¬)', 'Ø§ÙØªØ§Ø±ÙØ®'],
          rows: sideItems.map(s => [s.description, fmt(s.amount), fmtDate(s.date)]),
        } as CsvSheet,
      ],
      filename: `finance-${monthName(month)}-${year}`,
    }
  }

  function buildPDF(): PdfOptions {
    const expRows = expenses.map((e, i) => {
      const amt = resolveAmount(e, subIncome)
      return `<tr>
        <td>${i + 1}</td>
        <td>${e.name}</td>
        <td class="amount">${fmt(amt)} Ø¬</td>
        <td style="font-size:9pt;color:#666">${e.notes ?? ''}</td>
      </tr>`
    }).join('')

    const sideRows = sideItems.map((s, i) =>
      `<tr>
        <td>${i + 1}</td>
        <td>${s.description}</td>
        <td class="amount">${fmt(s.amount)} Ø¬</td>
        <td>${fmtDate(s.date)}</td>
      </tr>`
    ).join('')

    const body = `
      <div class="pdf-section">
        <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr)">
          <div class="kpi-card"><div class="kpi-label">Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª</div><div class="kpi-value">${fmt(subIncome)} Ø¬</div></div>
          <div class="kpi-card"><div class="kpi-label">Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø¬Ø§ÙØ¨ÙØ©</div><div class="kpi-value">${fmt(sideTotal)} Ø¬</div></div>
          <div class="kpi-card"><div class="kpi-label">Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ</div><div class="kpi-value">${fmt(totalExpenses)} Ø¬</div></div>
        </div>
      </div>
      <div class="pdf-section">
        <div class="pdf-section-title">Ø¨ÙÙØ¯ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ</div>
        <table>
          <thead><tr><th>#</th><th>Ø§ÙØ¨ÙØ¯</th><th>Ø§ÙÙâ¦Ø¨ÙØº</th><th>Ùâ¦ÙØ§Ø­Ø¸Ø§Øª</th></tr></thead>
          <tbody>${expRows || '<tr><td colspan="4">ÙØ§ ØªÙØ¬Ø¯ Ø¨ÙÙØ¯</td></tr>'}</tbody>
          <tr class="total-row"><td colspan="2">Ø§ÙØ¥Ø¬Ùâ¦Ø§ÙÙ</td><td>${fmt(totalExpenses)} Ø¬</td><td></td></tr>
        </table>
      </div>
      ${sideItems.length > 0 ? `
      <div class="pdf-section">
        <div class="pdf-section-title">Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ¬Ø§ÙØ¨ÙØ©</div>
        <table>
          <thead><tr><th>#</th><th>Ø§ÙÙØµÙ</th><th>Ø§ÙÙâ¦Ø¨ÙØº</th><th>Ø§ÙØªØ§Ø±ÙØ®</th></tr></thead>
          <tbody>${sideRows}</tbody>
          <tr class="total-row"><td colspan="2">Ø§ÙØ¥Ø¬Ùâ¦Ø§ÙÙ</td><td>${fmt(sideTotal)} Ø¬</td><td></td></tr>
        </table>
      </div>` : ''}
    `
    return { title: t('finance_title'), subtitle: `${monthName(month)} ${year}`, body } as PdfOptions
  }

  // ââââ Render ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  return (
    <div className="animate-fade-in" dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      <PageHeader
        title={t('finance_title')} subtitle={t('finance_subtitle')}
        month={month} year={year} onMonthChange={setMonth} onYearChange={setYear}
        actions={<ExportButtons label={t('finance_title')} onCSV={buildCSV} onPDF={buildPDF} />}
      />

      {/* KPIs */}
      <div className="grid-3col">
        <StatCard title={t('finance_sub_income')} value={`${subIncome.toLocaleString()} ${t('currency')}`}     icon={Wallet}       color="blue"   />
        <StatCard title={t('finance_side_income')} value={`${sideTotal.toLocaleString()} ${t('currency')}`}    icon={ShoppingBag}  color="yellow" />
        <StatCard title={t('finance_total_exp')}   value={`${totalExpenses.toLocaleString()} ${t('currency')}`} icon={TrendingDown} color="red"    />
      </div>

      {/* Tab strip */}
      <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <div className="tab-strip-bg" style={{ display: 'inline-flex', gap: '4px', padding: '4px', minWidth: 'max-content' }}>
          {tabs.map(({ key, labelKey, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)} style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.5rem 1rem', borderRadius: '9px',
              fontSize: '0.84rem', fontWeight: 700, border: 'none', cursor: 'pointer',
              minHeight: '44px',
              backgroundColor: tab === key ? 'var(--accent)' : 'transparent',
              color: tab === key ? 'var(--text-on-volt)' : 'var(--text-secondary)',
              boxShadow: tab === key ? 'var(--shadow-sm)' : 'none',
              transition: 'background-color 0.15s, color 0.15s',
              whiteSpace: 'nowrap',
            }}>
              <Icon size={13} strokeWidth={2.5} />
              {t(labelKey as Parameters<typeof t>[0])}
            </button>
          ))}
        </div>
      </div>

      {/* ââââ Expenses tab ââââ */}
      {tab === 'expenses' && (
        <div className="grid-2col">
          <Card>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <PlusCircle size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <CardTitle>Ø¥Ø¶Ø§ÙØ© Ø¨ÙØ¯ Ùâ¦ØµØ±ÙÙ</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={addExpense} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <div style={{ display: 'flex', gap: '0.625rem', alignItems: 'flex-end' }}>
                  <div style={{ flex: '2 1 0', minWidth: 0 }}>
                    <label style={labelStyle}>Ø§ÙØ¨ÙØ¯</label>
                    <input
                      required
                      value={expForm.name}
                      onChange={e => setExpForm({ ...expForm, name: e.target.value })}
                      style={{ ...inputStyle, minHeight: '44px' }}
                      placeholder="Ùâ¦Ø«Ø§Ù: Ø¥ÙØ¬Ø§Ø±Ø ÙÙØ±Ø¨Ø§Ø¡..."
                    />
                  </div>
                  <div style={{ flex: '1 1 0', minWidth: 0 }}>
                    <label style={labelStyle}>Ø§ÙØªÙÙÙØ© (Ø¬)</label>
                    <input
                      required
                      type="number" min="0" step="0.01"
                      value={expForm.fixedAmount}
                      onChange={e => setExpForm({ ...expForm, fixedAmount: e.target.value })}
                      style={{ ...inputStyle, minHeight: '44px' }}
                      placeholder="0" inputMode="decimal" dir="ltr"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowExpNotes(v => !v)}
                    title={showExpNotes ? 'Ø¥Ø®ÙØ§Ø¡ Ø§ÙÙâ¦ÙØ§Ø­Ø¸Ø©' : 'Ø¥Ø¶Ø§ÙØ© Ùâ¦ÙØ§Ø­Ø¸Ø©'}
                    style={{
                      flexShrink: 0, width: '44px', height: '44px',
                      borderRadius: '10px',
                      border: `1.5px solid ${showExpNotes ? 'var(--accent)' : 'var(--border-strong)'}`,
                      backgroundColor: showExpNotes ? 'var(--accent-subtle)' : 'transparent',
                      color: showExpNotes ? 'var(--accent)' : 'var(--text-muted)',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1.3rem', fontWeight: 400, lineHeight: 1,
                      transition: 'background-color 0.15s, border-color 0.15s, color 0.15s',
                    }}
                  >+</button>
                </div>

                {showExpNotes && (
                  <div>
                    <label style={labelStyle}>Ùâ¦ÙØ§Ø­Ø¸Ø© (Ø§Ø®ØªÙØ§Ø±Ù)</label>
                    <input
                      value={expForm.notes}
                      onChange={e => setExpForm({ ...expForm, notes: e.target.value })}
                      style={{ ...inputStyle, minHeight: '44px' }}
                      placeholder="Ø£Ù ØªÙØ§ØµÙÙ Ø¥Ø¶Ø§ÙÙØ©..."
                    />
                  </div>
                )}

                <button type="submit" disabled={loading}
                  style={{ ...btnPrimary, width: '100%', minHeight: '44px', opacity: loading ? 0.6 : 1 }}>
                  <PlusCircle size={14} strokeWidth={2.5} />
                  {loading ? 'Ø¬Ø§Ø±Ù Ø§ÙØ¥Ø¶Ø§ÙØ©...' : 'Ø¥Ø¶Ø§ÙØ© Ø§ÙØ¨ÙØ¯'}
                </button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Ø¨ÙÙØ¯ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ</CardTitle></CardHeader>
            <CardContent>
              {expenses.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '2rem 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  ÙØ§ ØªÙØ¬Ø¯ Ø¨ÙÙØ¯ Ùâ¦ØµØ§Ø±ÙÙ
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {expenses.map(e => {
                    const amount = resolveAmount(e, subIncome)
                    return (
                      <div key={e.id} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        gap: '0.5rem', padding: '0.75rem 0.875rem',
                        borderRadius: '10px', backgroundColor: 'var(--bg-surface)',
                      }}>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {e.name}
                          </p>
                          {e.notes && (
                            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {e.notes}
                            </p>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
                          <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                            {amount.toLocaleString()} Ø¬
                          </span>
                          <button
                            onClick={() => delExpense(e.id)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--destructive)', display: 'flex', padding: '4px', minHeight: '36px', minWidth: '36px', alignItems: 'center', justifyContent: 'center', borderRadius: '6px' }}
                            onMouseEnter={el => { el.currentTarget.style.color = 'var(--destructive-hover)' }}
                            onMouseLeave={el => { el.currentTarget.style.color = 'var(--destructive)' }}
                          >
                            <Trash2 size={14} strokeWidth={2} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1.5px solid var(--border-default)', fontWeight: 800, fontSize: '0.875rem' }}>
                    <span style={{ color: 'var(--text-primary)' }}>Ø§ÙØ¥Ø¬Ùâ¦Ø§ÙÙ</span>
                    <span style={{ color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>{totalExpenses.toLocaleString()} Ø¬</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ââââ Side Income tab ââââ */}
      {tab === 'side' && (
        <div className="grid-2col">
          <Card>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShoppingBag size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <CardTitle>Ø¥Ø¶Ø§ÙØ© Ø¥ÙØ±Ø§Ø¯ Ø¬Ø§ÙØ¨Ù</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div style={{ ...calloutInfo, display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '1rem' }}>
                <Info size={14} strokeWidth={2} style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ¬Ø§ÙØ¨ÙØ© ØªÙØ¶Ø§Ù ÙÙØ¯Ø®Ù Ø§ÙØ¹Ø§Ùâ¦ ÙÙØ§ ØªØ¤Ø«Ø± Ø¹ÙÙ Ø­Ø³Ø§Ø¨Ø§Øª Ø§ÙÙØ³Ø¨</span>
              </div>
              <form onSubmit={addSide} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                <div>
                  <label style={labelStyle}>Ø§ÙÙØµÙ</label>
                  <input required value={sideForm.description}
                    onChange={e => setSideForm({ ...sideForm, description: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }}
                    placeholder="Ùâ¦Ø«Ø§Ù: Ø¨ÙØ¹ Ø´ÙØ·Ø ØªØ³ØªØ ÙØ§Ùâ¦Ø¨..." />
                </div>
                <div>
                  <label style={labelStyle}>Ø§ÙÙâ¦Ø¨ÙØº (Ø¬)</label>
                  <input required type="number" min="0" value={sideForm.amount}
                    onChange={e => setSideForm({ ...sideForm, amount: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }}
                    placeholder="0" inputMode="numeric" />
                </div>
                <div>
                  <label style={labelStyle}>ØªØ§Ø±ÙØ® Ø§ÙØ¯ÙØ¹</label>
                  <input type="date" value={sideForm.date}
                    onChange={e => setSideForm({ ...sideForm, date: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }} />
                </div>
                <button type="submit" disabled={loading}
                  style={{ ...btnNeon, width: '100%', minHeight: '44px', opacity: loading ? 0.6 : 1 }}>
                  <PlusCircle size={14} strokeWidth={2.5} />
                  {loading ? 'Ø¬Ø§Ø±Ù Ø§ÙØ¥Ø¶Ø§ÙØ©...' : 'Ø¥Ø¶Ø§ÙØ© Ø¥ÙØ±Ø§Ø¯'}
                </button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <CardTitle>Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ¬Ø§ÙØ¨ÙØ©</CardTitle>
                <span style={{ fontWeight: 900, fontSize: '0.95rem', color: 'var(--accent)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                  {sideTotal.toLocaleString()} Ø¬
                </span>
              </div>
            </CardHeader>
            <CardContent>
              {sideItems.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '2rem 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  ÙØ§ ØªÙØ¬Ø¯ Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø¬Ø§ÙØ¨ÙØ©
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {sideItems.map(s => (
                    <div key={s.id} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      gap: '0.5rem', padding: '0.75rem 0.875rem',
                      borderRadius: '10px', backgroundColor: 'var(--bg-surface)',
                    }}>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {s.description}
                        </p>
                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>
                          {new Date(s.date).toLocaleDateString('ar-EG')}
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
                        <span style={{ fontWeight: 800, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                          {s.amount.toLocaleString()} Ø¬
                        </span>
                        <button onClick={() => delSide(s.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--destructive)', display: 'flex', padding: '4px', minHeight: '36px', minWidth: '36px', alignItems: 'center', justifyContent: 'center', borderRadius: '6px' }}
                          onMouseEnter={el => { el.currentTarget.style.color = 'var(--destructive-hover)' }}
                          onMouseLeave={el => { el.currentTarget.style.color = 'var(--destructive)' }}
                        >
                          <Trash2 size={14} strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ââââ Goals / Targets tab ââââ */}
      {tab === 'goals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          {/* ââââ Target Editor card (collapsible) ââââ */}
          <Card>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{
                    width: '28px', height: '28px', borderRadius: '8px',
                    backgroundColor: 'var(--accent)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                  }}>
                    <Target size={13} strokeWidth={2.5} color="var(--text-on-volt)" />
                  </div>
                  <CardTitle>{t('target_set_title')} ââ {monthName(month)} {year}</CardTitle>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {hasTargets && (
                    <button
                      onClick={resetMonthTargets}
                      disabled={resetting}
                      style={{
                        ...btnSecondary,
                        fontSize: '0.78rem', padding: '0.4rem 0.75rem',
                        color: 'var(--destructive)', borderColor: 'var(--destructive)',
                        opacity: resetting ? 0.5 : 1,
                      }}
                    >
                      {resetting
                        ? <><RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} /> Ø¬Ø§Ø±Ù Ø§ÙÙâ¦Ø³Ø­...</>
                        : <><Trash2 size={12} strokeWidth={2} /> {t('target_reset_month')}</>
                      }
                    </button>
                  )}
                  <button
                    onClick={() => setShowEditor(v => !v)}
                    style={{
                      ...btnSecondary,
                      fontSize: '0.78rem', padding: '0.4rem 0.75rem',
                      display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                    }}
                  >
                    {showEditor
                      ? <><ChevronUp size={13} strokeWidth={2} /> Ø·Ù Ø§ÙÙÙâ¦ÙØ°Ø¬</>
                      : <><ChevronDown size={13} strokeWidth={2} /> ØªØ¹Ø¯ÙÙ Ø§ÙØ£ÙØ¯Ø§Ù</>
                    }
                  </button>
                </div>
              </div>
            </CardHeader>

            {showEditor && (
              <CardContent>
                <TargetEditor
                  month={month}
                  year={year}
                  onSaved={() => loadTargets(month, year)}
                />
              </CardContent>
            )}
          </Card>

          {/* ââââ Target vs. Actual comparison ââââ */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <span style={{ display: 'block', width: '3px', height: '14px', borderRadius: '99px', backgroundColor: 'var(--accent)', flexShrink: 0 }} />
              <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                {t('target_vs_actual_title')} ââ {monthName(month)} {year}
              </span>
            </div>

            {reportLoading ? (
              <div style={{
                backgroundColor: 'var(--bg-surface)', borderRadius: '14px',
                padding: '2rem 1.5rem', textAlign: 'center',
                border: '1px solid var(--border-default)', color: 'var(--text-muted)',
                fontSize: '0.875rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}>
                <RefreshCw size={16} strokeWidth={2} style={{ animation: 'spin 1s linear infinite', color: 'var(--accent)' }} />
                {t('target_loading_report')}
              </div>
            ) : report ? (
              <TargetsVsActual
                rows={computeAchievements(report, targets)}
                currency={t('currency')}
              />
            ) : (
              <div style={{
                backgroundColor: 'var(--bg-surface)', borderRadius: '14px',
                padding: '2rem 1.5rem', textAlign: 'center',
                border: '1px solid var(--border-default)', color: 'var(--text-muted)',
                fontSize: '0.875rem',
              }}>
                {t('error_load')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ââââ Config / Finance Settings tab ââââ */}
      {tab === 'config' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* Ø§ÙÙØ¯Ù Ø§ÙØ´ÙØ±Ù Ø§ÙØ§ÙØªØ±Ø§Ø¶Ù */}
          <Card>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Target size={13} strokeWidth={2.5} color="var(--text-on-volt)" />
                </div>
                <CardTitle>Ø§ÙÙØ¯Ù Ø§ÙØ´ÙØ±Ù Ø§ÙØ§ÙØªØ±Ø§Ø¶Ù</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 180px', maxWidth: '240px' }}>
                  <label style={labelStyle}>Ø§ÙÙØ¯Ù ({settings.currency})</label>
                  <input
                    type="number" min={0}
                    value={settings.monthlyTarget}
                    onChange={e => updateConfig('monthlyTarget', parseInt(e.target.value) || 0)}
                    style={{ ...inputStyle, minHeight: '44px' }}
                    dir="ltr"
                    placeholder="0"
                  />
                </div>
                <button
                  onClick={saveConfig}
                  style={{
                    ...btnPrimary, minHeight: '44px',
                    ...(configSaved ? {
                      backgroundColor: 'var(--status-success-bg)',
                      color: 'var(--status-success-text)',
                      border: '1.5px solid var(--status-success-text)',
                    } : {}),
                  }}
                >
                  {configSaved
                    ? <><Check size={14} strokeWidth={2.5} /> ØªÙâ¦ Ø§ÙØ­ÙØ¸</>
                    : 'Ø­ÙØ¸'}
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Ø£ÙØ¯Ø§Ù ØªÙØµÙÙÙØ© ÙÙÙ Ø´ÙØ± */}
          <Card>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Target size={13} strokeWidth={2.5} color="var(--text-on-volt)" />
                  </div>
                  <CardTitle>{t('target_set_title')} ââ {monthName(month)} {year}</CardTitle>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {Object.values(targets).some(v => v > 0) && (
                    <button
                      onClick={resetMonthTargets}
                      disabled={resetting}
                      style={{ ...btnSecondary, fontSize: '0.78rem', padding: '0.4rem 0.75rem', color: 'var(--destructive)', borderColor: 'var(--destructive)', opacity: resetting ? 0.5 : 1 }}
                    >
                      {resetting
                        ? <><RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} /> Ø¬Ø§Ø±Ù Ø§ÙÙâ¦Ø³Ø­...</>
                        : <><Trash2 size={12} strokeWidth={2} /> {t('target_reset_month')}</>}
                    </button>
                  )}
                  <button
                    onClick={() => setShowEditor(v => !v)}
                    style={{ ...btnSecondary, fontSize: '0.78rem', padding: '0.4rem 0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                  >
                    {showEditor
                      ? <><ChevronUp size={13} strokeWidth={2} /> Ø·Ù</>
                      : <><ChevronDown size={13} strokeWidth={2} /> ØªØ¹Ø¯ÙÙ</>}
                  </button>
                </div>
              </div>
            </CardHeader>
            {showEditor && (
              <CardContent>
                <TargetEditor month={month} year={year} onSaved={() => loadTargets(month, year)} />
              </CardContent>
            )}
          </Card>

          {/* ØªØµÙÙÙØ§Øª Ø§ÙÙâ¦ØµØ§Ø±ÙÙ */}
          <Card>
            <CardHeader>
              <CardTitle>{t('expense_cats')}</CardTitle>
            </CardHeader>
            <CardContent>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.875rem', lineHeight: 1.6 }}>
                Ø§ÙØªØµÙÙÙØ§Øª Ø§ÙÙâ¦Ø³ØªØ®Ø¯Ùâ¦Ø© ÙØªØ¨ÙÙØ¨ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ ÙÙ Ø§ÙØªÙØ§Ø±ÙØ± Ø§ÙØ´ÙØ±ÙØ©.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {[
                  t('expense_field'), t('expense_salaries'), t('expense_tools'),
                  t('expense_meetings'), t('expense_marketing'), t('expense_other'),
                ].map((label, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: '0.625rem',
                    padding: '0.625rem 0.875rem', borderRadius: '8px',
                    backgroundColor: 'var(--bg-surface)',
                    fontSize: '0.875rem', color: 'var(--text-primary)', fontWeight: 500,
                  }}>
                    <span style={{ width: '6px', height: '6px', borderRadius: '99px', backgroundColor: 'var(--accent)', flexShrink: 0 }} />
                    {label}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
    </div>
  )
}
