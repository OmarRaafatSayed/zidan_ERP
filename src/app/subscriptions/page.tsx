'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  ClipboardList, PlusCircle, ChevronDown, FileX,
  Settings2, Check, Dumbbell, X, Pencil, Trash2, Plus,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import PageHeader from '@/components/PageHeader'
import SmartSearch, { type PlayerResult } from '@/components/SmartSearch'
import { inputStyle, labelStyle, btnPrimary, btnSecondary, btnDestructive, selectStyle } from '@/lib/styles'
import ExportButtons from '@/components/ExportButtons'
import { fmt, fmtDate } from '@/lib/export'
import type { CsvSheet, PdfOptions } from '@/lib/export'
import { loadSettings, saveSettings, type SystemSettings } from '@/lib/systemSettings'

/* ── Types ─────────────────────────────────────────────────────────── */
interface Branch { id: number; name: string; ageGroups: BranchAgeGroupItem[] }
interface BranchAgeGroupItem { ageGroupKey: string; label: string; labelEn: string }
interface PricingRow { ageGroup: string; trainingType: string; price: number }
interface TrainingType { id: number; key: string; label: string; icon: string; order: number }
interface Subscription {
  id: number
  player: { name: string; phone: string | null }
  branch: { name: string }
  ageGroupKey: string | null
  trainingType: string | null
  amount: number; startDate: string; endDate: string; status: string
}

type PageTab = 'subscriptions' | 'training'
type BadgeVar = 'neon' | 'danger' | 'default'
const sv = (s: string): BadgeVar => s === 'active' ? 'neon' : s === 'expired' ? 'danger' : 'default'
const sl = (s: string) => s === 'active' ? 'نشط' : s === 'expired' ? 'منتهي' : 'ملغي'
const trainingLabel = (key: string | null, types: TrainingType[]) =>
  types.find(t => t.key === key)?.label ?? key ?? '—'

/* ── Toggle ─────────────────────────────────────────────────────────── */
function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!on)} style={{
      width: '40px', height: '22px', borderRadius: '99px',
      border: 'none', cursor: 'pointer', flexShrink: 0,
      backgroundColor: on ? 'var(--accent)' : 'var(--border-strong)',
      position: 'relative', transition: 'background-color 0.2s',
    }}>
      <span style={{
        position: 'absolute', top: '3px', left: on ? '21px' : '3px',
        width: '16px', height: '16px', borderRadius: '99px',
        backgroundColor: 'var(--bg-card)',
        transition: 'left 0.2s cubic-bezier(0.4,0,0.2,1)', display: 'block',
      }} />
    </button>
  )
}

/* ══════════════════════════════════════════════════════════════════════ */
export default function SubscriptionsPage() {
  const [pageTab, setPageTab] = useState<PageTab>('subscriptions')

  /* ── Shared data ── */
  const [branches,      setBranches]      = useState<Branch[]>([])
  const [trainingTypes, setTrainingTypes] = useState<TrainingType[]>([])
  const [pricing,       setPricing]       = useState<PricingRow[]>([])

  /* ── Subscriptions state ── */
  const [subscriptions,  setSubscriptions]  = useState<Subscription[]>([])
  const [showForm,       setShowForm]       = useState(false)
  const [playerSearch,   setPlayerSearch]   = useState('')
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerResult | null>(null)
  const [filterBranch,   setFilterBranch]   = useState('')
  const [loading,        setLoading]        = useState(false)
  const [form, setForm] = useState({
    playerId: '', branchId: '', ageGroupKey: '', amount: '', startDate: '', endDate: '', notes: '',
  })

  /* ── Training types CRUD state ── */
  const [ttShowForm,   setTtShowForm]   = useState(false)
  const [ttEditId,     setTtEditId]     = useState<number | null>(null)
  const [ttLabel,      setTtLabel]      = useState('')
  const [ttIcon,       setTtIcon]       = useState('🏋️')
  const [ttSubmitting, setTtSubmitting] = useState(false)

  /* ── Settings ── */
  const [settings,      setSettings]      = useState<SystemSettings>(loadSettings)
  const [settingsSaved, setSettingsSaved] = useState(false)
  function updateSetting<K extends keyof SystemSettings>(key: K, val: SystemSettings[K]) {
    setSettings(s => ({ ...s, [key]: val })); setSettingsSaved(false)
  }
  function handleSettingsSave() {
    saveSettings(settings); setSettingsSaved(true)
    setTimeout(() => setSettingsSaved(false), 2500)
  }

  /* ── Derived ── */
  const selectedBranchAgeGroups =
    branches.find(b => String(b.id) === form.branchId)?.ageGroups ?? []

  /* ── Loaders ── */
  const loadBranches = useCallback(() => {
    fetch('/api/branches').then(r => r.ok ? r.json() : Promise.reject()).then(setBranches).catch(() => {})
  }, [])

  function loadSubs() {
    fetch('/api/subscriptions').then(r => r.json()).then(setSubscriptions)
  }

  function loadTrainingTypes() {
    fetch('/api/training-types').then(r => r.json())
      .then((d: TrainingType[]) => setTrainingTypes(Array.isArray(d) ? d : []))
      .catch(() => {})
  }

  useEffect(() => {
    loadBranches(); loadSubs(); loadTrainingTypes()
    fetch('/api/pricing-config').then(r => r.json())
      .then((d: { pricing: PricingRow[] }) => setPricing(d.pricing ?? []))
  }, [loadBranches])

  useEffect(() => {
    const onFocus = () => loadBranches()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [loadBranches])

  useEffect(() => {
    filterBranch
      ? fetch(`/api/subscriptions?branchId=${filterBranch}`).then(r => r.json()).then(setSubscriptions)
      : loadSubs()
  }, [filterBranch])

  /* auto end date */
  useEffect(() => {
    if (form.startDate && settings.defaultSubDays) {
      const end = new Date(form.startDate)
      end.setDate(end.getDate() + settings.defaultSubDays)
      setForm(f => ({ ...f, endDate: end.toISOString().split('T')[0] }))
    }
  }, [form.startDate, settings.defaultSubDays])

  const resetForm = () => {
    setForm({ playerId: '', branchId: '', ageGroupKey: '', amount: '', startDate: '', endDate: '', notes: '' })
    setPlayerSearch(''); setSelectedPlayer(null)
  }

  async function submitSub(e: React.FormEvent) {
    e.preventDefault(); setLoading(true)
    await fetch('/api/subscriptions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setLoading(false); setShowForm(false); resetForm(); loadSubs()
  }

  /* ── Training type handlers ── */
  function startAddTt()  { setTtEditId(null); setTtLabel(''); setTtIcon('🏋️'); setTtShowForm(true) }
  function startEditTt(tt: TrainingType) { setTtEditId(tt.id); setTtLabel(tt.label); setTtIcon(tt.icon); setTtShowForm(true) }
  function resetTtForm() { setTtShowForm(false); setTtEditId(null); setTtLabel(''); setTtIcon('🏋️') }

  async function submitTt() {
    if (!ttLabel.trim()) return
    setTtSubmitting(true)
    if (ttEditId) {
      await fetch('/api/training-types', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: ttEditId, label: ttLabel, icon: ttIcon }),
      })
    } else {
      await fetch('/api/training-types', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: ttLabel, icon: ttIcon }),
      })
    }
    setTtSubmitting(false); resetTtForm(); loadTrainingTypes()
  }

  async function deleteTt(tt: TrainingType) {
    if (!confirm(`حذف "${tt.label}"؟`)) return
    await fetch('/api/training-types', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: tt.id }),
    })
    loadTrainingTypes()
  }

  /* ── Export ── */
  const exportBtn = subscriptions.length > 0 ? (
    <ExportButtons
      label="الاشتراكات"
      onCSV={() => ({
        sheets: [{
          name: 'الاشتراكات',
          headers: ['اللاعب', 'الموبايل', 'الفرع', 'المبلغ (ج)', 'البداية', 'الانتهاء', 'الحالة'],
          rows: subscriptions.map(s => [
            s.player.name, s.player.phone ?? '', s.branch.name,
            fmt(s.amount), fmtDate(s.startDate), fmtDate(s.endDate), sl(s.status),
          ]),
        } as CsvSheet],
        filename: 'الاشتراكات',
      })}
      onPDF={() => {
        const total = subscriptions.reduce((s, x) => s + x.amount, 0)
        return {
          title: 'الاشتراكات',
          body: `<div class="pdf-section">
            <table>
              <thead><tr><th>#</th><th>اللاعب</th><th>الفرع</th><th>المبلغ</th><th>البداية</th><th>الانتهاء</th><th>الحالة</th></tr></thead>
              <tbody>${subscriptions.map((s, i) => `<tr><td>${i+1}</td><td>${s.player.name}</td><td>${s.branch.name}</td><td>${fmt(s.amount)} ج</td><td>${fmtDate(s.startDate)}</td><td>${fmtDate(s.endDate)}</td><td>${sl(s.status)}</td></tr>`).join('')}</tbody>
              <tr class="total-row"><td colspan="3">الإجمالي</td><td>${fmt(total)} ج</td><td colspan="3"></td></tr>
            </table></div>`,
        } as PdfOptions
      }}
    />
  ) : null

  /* ── Tab strip ── */
  const tabs: { key: PageTab; label: string; icon: React.ElementType }[] = [
    { key: 'subscriptions', label: 'الاشتراكات', icon: ClipboardList },
    { key: 'training',      label: 'أنواع التدريب', icon: Dumbbell },
  ]

  return (
    <div className="animate-fade-in" dir="rtl" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      <PageHeader title="الاشتراكات والتدريبات" subtitle="إدارة اشتراكات اللاعبين وأنواع التدريب" />

      {/* ── Page tab strip ── */}
      <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <div className="tab-strip-bg" style={{ display: 'inline-flex', gap: '4px', padding: '4px', minWidth: 'max-content' }}>
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setPageTab(key)} style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
              padding: '0.5rem 1rem', borderRadius: '9px',
              fontSize: '0.84rem', fontWeight: 700, border: 'none', cursor: 'pointer',
              minHeight: '44px', whiteSpace: 'nowrap',
              backgroundColor: pageTab === key ? 'var(--accent)' : 'transparent',
              color: pageTab === key ? 'var(--text-on-volt)' : 'var(--text-secondary)',
              transition: 'background-color 0.15s, color 0.15s',
            }}>
              <Icon size={13} strokeWidth={2.5} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ══════════════ TAB: الاشتراكات ══════════════ */}
      {pageTab === 'subscriptions' && (
        <>
          {/* Filter + actions bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                <ClipboardList size={15} strokeWidth={2} style={{ position: 'absolute', right: '0.75rem', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <ChevronDown size={13} strokeWidth={2.5} style={{ position: 'absolute', left: '0.65rem', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)}
                  style={{ ...selectStyle, paddingRight: '2.25rem', paddingLeft: '2rem', minHeight: '44px' }}>
                  <option value="">كل الفروع</option>
                  {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{subscriptions.length} اشتراك</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {exportBtn}
              <button onClick={() => { setShowForm(v => !v); if (showForm) resetForm() }}
                style={{ ...btnPrimary, padding: '0.5rem 1rem', minHeight: '44px' }}>
                {showForm
                  ? <><X size={15} strokeWidth={2.5} /><span>إلغاء</span></>
                  : <><PlusCircle size={15} strokeWidth={2.5} /><span style={{ whiteSpace: 'nowrap' }}>اشتراك جديد</span></>}
              </button>
            </div>
          </div>

          {/* ── Add Form ── */}
          {showForm && (
            <Card>
              <CardHeader>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ClipboardList size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  <CardTitle>تسجيل اشتراك جديد</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitSub} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <SmartSearch
                    label="اللاعب"
                    placeholder="ابحث بالاسم أو الموبايل..."
                    value={playerSearch}
                    onChange={v => { setPlayerSearch(v); if (selectedPlayer) { setSelectedPlayer(null); setForm(f => ({ ...f, playerId: '' })) } }}
                    onSelect={p => { setSelectedPlayer(p); setPlayerSearch(p.name + (p.phone ? '  ·  ' + p.phone : '')); setForm(f => ({ ...f, playerId: String(p.id) })) }}
                    onClear={() => { setSelectedPlayer(null); setPlayerSearch(''); setForm(f => ({ ...f, playerId: '' })) }}
                    confirmed={!!selectedPlayer}
                    hint="اكتب حرفين على الأقل للبحث"
                  />

                  <div className="form-grid">
                    {/* Branch */}
                    <div>
                      <label style={labelStyle}>الفرع</label>
                      <select required value={form.branchId}
                        onChange={e => setForm({ ...form, branchId: e.target.value, ageGroupKey: '' })}
                        style={{ ...inputStyle, minHeight: '44px' }}>
                        <option value="">اختر الفرع...</option>
                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </div>

                    {/* Age group */}
                    <div>
                      <label style={labelStyle}>الفئة العمرية</label>
                      <select value={form.ageGroupKey}
                        onChange={e => setForm({ ...form, ageGroupKey: e.target.value })}
                        style={{ ...inputStyle, minHeight: '44px' }}
                        disabled={!form.branchId || selectedBranchAgeGroups.length === 0}>
                        <option value="">{!form.branchId ? 'اختر الفرع أولاً...' : selectedBranchAgeGroups.length === 0 ? 'لا توجد فئات' : 'اختر الفئة...'}</option>
                        {selectedBranchAgeGroups.map(ag => (
                          <option key={ag.ageGroupKey} value={ag.ageGroupKey}>
                            {ag.label}{ag.labelEn ? ` (${ag.labelEn})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Amount */}
                    <div>
                      <label style={labelStyle}>المبلغ (ج)</label>
                      <input required type="number" min="0" value={form.amount}
                        onChange={e => setForm({ ...form, amount: e.target.value })}
                        style={{ ...inputStyle, minHeight: '44px' }} placeholder="0" inputMode="numeric" />
                    </div>

                    {/* Start date */}
                    <div>
                      <label style={labelStyle}>تاريخ البداية</label>
                      <input required type="date" value={form.startDate}
                        onChange={e => setForm({ ...form, startDate: e.target.value })}
                        style={{ ...inputStyle, minHeight: '44px' }} />
                    </div>

                    {/* End date */}
                    <div>
                      <label style={labelStyle}>
                        تاريخ الانتهاء
                        {settings.defaultSubDays > 0 && (
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 500, marginRight: '0.4rem' }}>• يُحسب تلقائياً</span>
                        )}
                      </label>
                      <input required type="date" value={form.endDate}
                        onChange={e => setForm({ ...form, endDate: e.target.value })}
                        style={{ ...inputStyle, minHeight: '44px' }} />
                    </div>

                    {/* Notes */}
                    <div style={{ gridColumn: '1/-1' }}>
                      <label style={labelStyle}>ملاحظات</label>
                      <input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                        style={{ ...inputStyle, minHeight: '44px' }} placeholder="ملاحظات..." />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <button type="submit" disabled={loading || !form.playerId}
                      style={{ ...btnPrimary, minHeight: '44px', flex: '1 1 140px', opacity: (loading || !form.playerId) ? 0.5 : 1 }}>
                      {loading ? 'جاري الحفظ...' : 'تسجيل الاشتراك'}
                    </button>
                    <button type="button" onClick={() => { setShowForm(false); resetForm() }}
                      style={{ ...btnSecondary, minHeight: '44px', flex: '0 0 auto' }}>إلغاء</button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* ── List ── */}
          <Card>
            {subscriptions.length > 0 && (
              <CardHeader>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <CardTitle>قائمة الاشتراكات</CardTitle>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{subscriptions.length}</span>
                </div>
              </CardHeader>
            )}
            <CardContent>
              {subscriptions.length === 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1rem', gap: '0.625rem', textAlign: 'center' }}>
                  <div style={{ width: '52px', height: '52px', borderRadius: '16px', backgroundColor: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FileX size={24} strokeWidth={1.5} color="var(--text-disabled)" />
                  </div>
                  <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)' }}>لا توجد اشتراكات</p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: '220px', lineHeight: 1.5 }}>سجّل اشتراكاً جديداً بالضغط على «اشتراك جديد»</p>
                </div>
              ) : (
                <>
                  <div className="mobile-card-list">
                    {subscriptions.map(s => <SubscriptionCard key={s.id} sub={s} trainingTypes={trainingTypes} />)}
                  </div>
                  <div className="table-desktop table-scroll">
                    <table style={{ width: '100%', minWidth: '580px', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                      <thead>
                        <tr>
                          {['اللاعب', 'الفرع', 'المبلغ', 'البداية', 'الانتهاء', 'الحالة'].map(h => (
                            <th key={h} style={{ padding: '0 0.5rem 0.75rem 0', fontWeight: 700, fontSize: '0.7rem', letterSpacing: '0.05em', color: 'var(--text-muted)', textAlign: 'right', borderBottom: '1.5px solid var(--border-default)', whiteSpace: 'nowrap' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {subscriptions.map((s, idx) => (
                          <tr key={s.id} style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: idx % 2 !== 0 ? 'var(--bg-surface-2)' : 'transparent' }}>
                            <td style={{ padding: '0.75rem 0.5rem 0.75rem 0', maxWidth: '130px' }}>
                              <p style={{ fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.player.name}</p>
                              {s.player.phone && <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', direction: 'ltr', textAlign: 'right' }}>{s.player.phone}</p>}
                            </td>
                            <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{s.branch.name}</td>
                            <td style={{ padding: '0.75rem 0.5rem', fontWeight: 800, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{s.amount.toLocaleString()} ج</td>
                            <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', direction: 'ltr', textAlign: 'right' }}>{new Date(s.startDate).toLocaleDateString('ar-EG')}</td>
                            <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', direction: 'ltr', textAlign: 'right' }}>{new Date(s.endDate).toLocaleDateString('ar-EG')}</td>
                            <td style={{ padding: '0.75rem 0' }}><Badge variant={sv(s.status)}>{sl(s.status)}</Badge></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* ── Settings Panel ── */}
          <Card>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Settings2 size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <CardTitle>إعدادات الاشتراكات</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={labelStyle}>مدة الاشتراك الافتراضية</label>
                  <select value={settings.defaultSubDays} onChange={e => updateSetting('defaultSubDays', parseInt(e.target.value))} style={{ ...inputStyle, minHeight: '44px' }}>
                    <option value={30}>شهر (30 يوم)</option>
                    <option value={90}>3 شهور (90 يوم)</option>
                    <option value={365}>سنة (365 يوم)</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>تحذير قرب الانتهاء (أيام)</label>
                  <input type="number" min={0} value={settings.expiryWarnDays} onChange={e => updateSetting('expiryWarnDays', parseInt(e.target.value) || 7)} style={{ ...inputStyle, minHeight: '44px' }} dir="ltr" />
                </div>
                <div>
                  <label style={labelStyle}>أيام السماح بعد الانتهاء</label>
                  <input type="number" min={0} value={settings.graceDays} onChange={e => updateSetting('graceDays', parseInt(e.target.value) || 0)} style={{ ...inputStyle, minHeight: '44px' }} dir="ltr" />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--bg-surface)' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>تفعيل QR Code للحضور</span>
                  <Toggle on={settings.enableQR} onChange={v => updateSetting('enableQR', v)} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--bg-surface)' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>تفعيل نظام الإحالة للزوار</span>
                  <Toggle on={settings.enableReferral} onChange={v => updateSetting('enableReferral', v)} />
                </div>
              </div>
              <button onClick={handleSettingsSave} style={{
                ...btnPrimary, minHeight: '44px',
                ...(settingsSaved ? { backgroundColor: 'var(--status-success-bg)', color: 'var(--status-success-text)', border: '1.5px solid var(--status-success-text)' } : {}),
              }}>
                {settingsSaved ? <><Check size={15} strokeWidth={2.5} /> تم الحفظ</> : 'حفظ الإعدادات'}
              </button>
            </CardContent>
          </Card>
        </>
      )}

      {/* ══════════════ TAB: أنواع التدريب ══════════════ */}
      {pageTab === 'training' && (
        <Card>
          <CardHeader>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Dumbbell size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <CardTitle>أنواع التدريب</CardTitle>
              </div>
              {!ttShowForm && (
                <button onClick={startAddTt} style={{ ...btnPrimary, padding: '0.45rem 0.875rem', fontSize: '0.84rem' }}>
                  <Plus size={14} strokeWidth={2.5} /> إضافة نوع
                </button>
              )}
            </div>
          </CardHeader>
          <CardContent>

            {/* Add / Edit form */}
            {ttShowForm && (
              <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '12px', padding: '1rem', marginBottom: '1rem', border: '1px solid var(--border-default)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.75rem', marginBottom: '0.75rem', alignItems: 'end' }}>
                  <div>
                    <label style={labelStyle}>اسم نوع التدريب *</label>
                    <input
                      value={ttLabel}
                      onChange={e => setTtLabel(e.target.value)}
                      placeholder="مثال: فتنس، كورة، سباحة..."
                      style={{ ...inputStyle, minHeight: '44px' }}
                      dir="rtl"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>الأيقونة</label>
                    <input
                      value={ttIcon}
                      onChange={e => setTtIcon(e.target.value)}
                      placeholder="🏋️"
                      style={{ ...inputStyle, minHeight: '44px', width: '70px', textAlign: 'center', fontSize: '1.3rem' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={submitTt} disabled={ttSubmitting || !ttLabel.trim()}
                    style={{ ...btnPrimary, padding: '0.5rem 1rem', opacity: (ttSubmitting || !ttLabel.trim()) ? 0.6 : 1 }}>
                    <Check size={14} strokeWidth={2.5} />
                    {ttSubmitting ? 'جاري الحفظ...' : ttEditId ? 'حفظ التعديل' : 'إضافة'}
                  </button>
                  <button onClick={resetTtForm} style={{ ...btnSecondary, padding: '0.5rem 1rem' }}>
                    <X size={14} strokeWidth={2} /> إلغاء
                  </button>
                </div>
              </div>
            )}

            {/* List */}
            {trainingTypes.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1rem', gap: '0.625rem', textAlign: 'center' }}>
                <div style={{ width: '52px', height: '52px', borderRadius: '16px', backgroundColor: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Dumbbell size={24} strokeWidth={1.5} color="var(--text-disabled)" />
                </div>
                <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)' }}>لا توجد أنواع تدريب</p>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: '240px', lineHeight: 1.5 }}>
                  أضف أنواع التدريب المتاحة في الأكاديمية
                </p>
                <button onClick={startAddTt} style={{ ...btnPrimary, marginTop: '0.5rem', minHeight: '44px' }}>
                  <Plus size={14} strokeWidth={2.5} /> إضافة نوع تدريب
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {trainingTypes.map(tt => (
                  <div key={tt.id} style={{
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    padding: '0.875rem 1rem', borderRadius: '12px',
                    backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)',
                  }}>
                    {/* Icon */}
                    <div style={{
                      width: '44px', height: '44px', borderRadius: '12px', flexShrink: 0,
                      backgroundColor: 'var(--accent-subtle)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1.4rem',
                    }}>
                      {tt.icon}
                    </div>

                    {/* Label */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{tt.label}</p>
                      <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px' }}>
                        {pricing.filter(p => p.trainingType === tt.key && p.price > 0).length} سعر مضبوط
                      </p>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0 }}>
                      <button onClick={() => startEditTt(tt)}
                        style={{ ...btnSecondary, padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}>
                        <Pencil size={13} strokeWidth={2} /> تعديل
                      </button>
                      <button onClick={() => deleteTt(tt)} style={btnDestructive} title="حذف">
                        <Trash2 size={14} strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

    </div>
  )
}

/* ── Mobile subscription card ── */
function SubscriptionCard({ sub: s, trainingTypes }: { sub: Subscription; trainingTypes: TrainingType[] }) {
  return (
    <div style={{ padding: '0.875rem', borderRadius: '12px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.player.name}</p>
          {s.player.phone && <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', direction: 'ltr', textAlign: 'right', marginTop: '1px' }}>{s.player.phone}</p>}
        </div>
        <Badge variant={s.status === 'active' ? 'neon' : s.status === 'expired' ? 'danger' : 'default'}>
          {s.status === 'active' ? 'نشط' : s.status === 'expired' ? 'منتهي' : 'ملغي'}
        </Badge>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ padding: '0.15rem 0.5rem', borderRadius: '6px', backgroundColor: 'var(--accent-subtle)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent)' }}>
          {s.branch.name}
        </span>
        {s.trainingType && (
          <span style={{ padding: '0.15rem 0.5rem', borderRadius: '6px', backgroundColor: 'var(--bg-surface-2)', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
            {trainingTypes.find(t => t.key === s.trainingType)?.icon} {trainingLabel(s.trainingType, trainingTypes)}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', direction: 'ltr' }}>
          {new Date(s.startDate).toLocaleDateString('ar-EG')}
          <span style={{ color: 'var(--text-disabled)', margin: '0 0.25rem' }}>→</span>
          {new Date(s.endDate).toLocaleDateString('ar-EG')}
        </span>
        <span style={{ fontWeight: 900, fontSize: '0.95rem', color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
          {s.amount.toLocaleString()} ج
        </span>
      </div>
    </div>
  )
}
