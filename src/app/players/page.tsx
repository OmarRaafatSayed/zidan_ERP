'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  Users, PlusCircle, Search, Phone, Mail,
  Calendar, FileX, ChevronDown, Trash2, Building2,
  Dumbbell, Pencil, Check, X, ClipboardList,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import StatCard from '@/components/StatCard'
import PageHeader from '@/components/PageHeader'
import { inputStyle, labelStyle, btnPrimary, btnSecondary } from '@/lib/styles'
import ExportButtons from '@/components/ExportButtons'
import { fmt, fmtDate } from '@/lib/export'
import type { CsvSheet, PdfOptions } from '@/lib/export'
import { useLocale } from '@/lib/LocaleContext'
import { useAuth } from '@/lib/AuthContext'
import { isSuperAdmin } from '@/lib/permissions'

// â”â” Constants â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
export interface AgeGroupOption  { id: number; key: string; label: string; labelEn: string; order: number }
export interface TrainingTypeOption { id: number; key: string; label: string; order: number }
export interface PricingRow      { ageGroup: string; trainingType: string; price: number }

// â”â” Types â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
interface Branch { id: number; name: string; year?: number }

// Session type options (must match Subscription.sessionType in schema.prisma)
const SESSION_TYPES = ['صباحي', 'مسائي']

interface Subscription {
  id: number
  branchId: number
  branch: { id: number; name: string }
  amount: number
  startDate: string
  endDate: string
  status: string
  sessionType: string | null
}

interface Player {
  id: number
  name: string
  phone: string | null
  email: string | null
  birthDate: string | null
  notes: string | null
  createdAt: string
  branchId: number | null
  branch: { id: number; name: string } | null
  ageGroup: string | null
  trainingType: string | null
  subscriptions: Subscription[]
}

interface PlayerAddon { id: number; name: string; price: number; qty: number }
const statusLabel   = (s: string) => s === 'active' ? 'نشط' : s === 'expired' ? 'منتهي' : 'ملغي'
const statusVariant = (s: string): 'neon' | 'danger' | 'default' =>
  s === 'active' ? 'neon' : s === 'expired' ? 'danger' : 'default'

function lookupPrice(pricing: PricingRow[], ag: string, tt: string): number | null {
  if (!ag || !tt) return null
  return pricing.find(r => r.ageGroup === ag && r.trainingType === tt)?.price ?? null
}

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
export default function PlayersPage() {
  const { t, dir } = useLocale()
  const { admin }  = useAuth()
  const superAdmin = isSuperAdmin(admin)

  const [players,       setPlayers]       = useState<Player[]>([])
  const [total,         setTotal]         = useState(0)
  const [branches,      setBranches]      = useState<Branch[]>([])
  const [ageGroups,     setAgeGroups]     = useState<AgeGroupOption[]>([])
  const [trainingTypes, setTrainingTypes] = useState<TrainingTypeOption[]>([])
  const [pricing,       setPricing]       = useState<PricingRow[]>([])
  const [query,     setQuery]     = useState('')
  const [showForm,  setShowForm]  = useState(false)
  const [loading,   setLoading]   = useState(false)
  const [expanded,  setExpanded]  = useState<number | null>(null)
  const [editId,    setEditId]    = useState<number | null>(null)

  // which player is showing the new-subscription mini-form
  const [subFormFor, setSubFormFor] = useState<number | null>(null)
  // which subscription is being edited inline { subId â’ field values }
  const [editingSub, setEditingSub] = useState<number | null>(null)
  const [subEdit, setSubEdit] = useState({ amount: '', sessionType: '', status: '', branchId: '', startDate: '', endDate: '' })

  const [addonItems,   setAddonItems]   = useState<Record<number, PlayerAddon[]>>({})
  const [addonFormFor, setAddonFormFor] = useState<number | null>(null)
  const [addonForm,    setAddonForm]    = useState({ name: '', price: '', qty: '1' })

  async function loadAddons(playerId: number) {
    const res = await fetch(`/api/player-addons?playerId=${playerId}`)
    if (res.ok) {
      const items = await res.json()
      setAddonItems(prev => ({ ...prev, [playerId]: items }))
    }
  }

  async function addAddon(playerId: number) {
    if (!addonForm.name.trim()) return
    setLoading(true)
    await fetch('/api/player-addons', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId, name: addonForm.name, price: addonForm.price, qty: addonForm.qty }),
    })
    setAddonForm({ name: '', price: '', qty: '1' })
    setLoading(false)
    loadAddons(playerId)
  }

  async function delAddon(addonId: number, playerId: number) {
    await fetch(`/api/player-addons?id=${addonId}`, { method: 'DELETE' })
    loadAddons(playerId)
  }

  const emptyForm = () => ({
    name: '', phone: '', email: '', birthDate: '', notes: '',
    branchId: '', ageGroup: '' as string,
    trainingType: '' as string,
  })
  const [form, setForm] = useState(emptyForm())

  const emptySubForm = () => ({
    branchId: '', amount: '', duration: '30',
  })
  const [subForm, setSubForm] = useState(emptySubForm())

  // â”â” Loaders â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const load = useCallback((q: string) => {
    fetch(`/api/players?q=${encodeURIComponent(q)}&take=100`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then((d: Player[]) => { setPlayers(d); if (!q) setTotal(d.length) })
      .catch(() => {})
  }, [])

  const loadBranches = useCallback(() => {
    fetch('/api/branches')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(setBranches)
      .catch(() => {})
  }, [])

  useEffect(() => { load(query) }, [query, load])

  useEffect(() => {
    loadBranches()
    fetch('/api/pricing-config')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then((d: { ageGroups: AgeGroupOption[]; pricing: PricingRow[] }) => {
        setAgeGroups(d.ageGroups ?? [])
        setPricing(d.pricing ?? [])
      })
      .catch(() => {})
    fetch('/api/training-types')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then((d: TrainingTypeOption[]) => setTrainingTypes(Array.isArray(d) ? d : []))
      .catch(() => {})
  }, [loadBranches])

  useEffect(() => {
    const onFocus = () => loadBranches()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [loadBranches])

  // â”â” Player form helpers â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const suggestedPrice = lookupPrice(pricing, form.ageGroup, form.trainingType)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const url    = editId ? `/api/players?id=${editId}` : '/api/players'
    const method = editId ? 'PATCH' : 'POST'
    await fetch(url, {
      method, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setLoading(false); setShowForm(false); setEditId(null); setForm(emptyForm())
    load(query)
  }

  function startEdit(p: Player) {
    setForm({
      name: p.name, phone: p.phone ?? '', email: p.email ?? '',
      birthDate: p.birthDate ? p.birthDate.slice(0, 10) : '',
      notes: p.notes ?? '',
      branchId: p.branchId ? String(p.branchId) : '',
      ageGroup: p.ageGroup || '',
      trainingType: p.trainingType || '',
    })
    setEditId(p.id); setShowForm(true); setExpanded(null)
  }

  async function deletePlayer(id: number) {
    if (!confirm('هل أنت متأكد من حذف هذا اللاعب؟')) return
    await fetch(`/api/players?id=${id}`, { method: 'DELETE' })
    load(query)
  }

  function cancelForm() { setShowForm(false); setEditId(null); setForm(emptyForm()) }

  // â”â” Subscription helpers â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  async function addSubscription(playerId: number) {
    if (!subForm.branchId || !subForm.amount) return
    setLoading(true)
    const start = new Date()
    const end   = new Date(start)
    end.setDate(end.getDate() + parseInt(subForm.duration || '30'))
    await fetch('/api/subscriptions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId,
        branchId:  subForm.branchId,
        amount:    subForm.amount,
        startDate: start.toISOString().split('T')[0],
        endDate:   end.toISOString().split('T')[0],
      }),
    })
    setLoading(false); setSubFormFor(null); setSubForm(emptySubForm())
    load(query)
  }

  function startEditSub(s: Subscription) {
    setEditingSub(s.id)
    setSubEdit({
      amount:      String(s.amount),
      sessionType: '',
      status:      s.status,
      branchId:    String(s.branchId),
      startDate:   s.startDate.slice(0, 10),
      endDate:     s.endDate.slice(0, 10),
    })
  }

  async function saveEditSub(subId: number) {
    setLoading(true)
    await fetch(`/api/subscriptions?id=${subId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(subEdit),
    })
    setLoading(false); setEditingSub(null)
    load(query)
  }

  async function deleteSub(subId: number) {
    if (!confirm('حذف هذا الاشتراك؟')) return
    await fetch(`/api/subscriptions?id=${subId}`, { method: 'DELETE' })
    load(query)
  }

  // â”â” Derived â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const activeCount = players.filter(p => p.subscriptions.some(s => s.status === 'active')).length
  const ageLabel = (ag: string | null) => {
    if (!ag) return null
    const found = ageGroups.find(g => g.key === ag)
    if (!found) return ag
    return (dir === 'ltr' && found.labelEn) ? found.labelEn : found.label
  }
  const trainLabel = (tt: string | null) => {
    if (!tt) return null
    return trainingTypes.find(t => t.key === tt)?.label ?? tt
  }

  // â”â” Export â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  function buildCSV(): { sheets: CsvSheet[]; filename: string } {
    return {
      sheets: [{ name: 'اللاعبون',
        headers: ['الاسم','الموبايل','الفرع','الفئة','نوع التدريب','عدد الاشتراكات','الحالة'],
        rows: players.map(p => [p.name, p.phone ?? '', p.branch?.name ?? '', ageLabel(p.ageGroup) ?? '',
          trainLabel(p.trainingType) ?? '', p.subscriptions.length,
          p.subscriptions.some(s => s.status === 'active') ? 'نشط' : 'غير نشط']),
      }],
      filename: 'قائمة-اللاعبين',
    }
  }

  function buildPDF(): PdfOptions {
    const rows = players.map((p, i) => `
      <tr><td>${i + 1}</td><td>${p.name}</td>
      <td dir="ltr" style="text-align:right">${p.phone ?? ' �'}</td>
      <td>${p.branch?.name ?? ' �'}</td><td>${ageLabel(p.ageGroup) ?? ' �'}</td>
      <td>${trainLabel(p.trainingType) ?? ' �'}</td><td>${p.subscriptions.length}</td>
      <td>${p.subscriptions.some(s => s.status === 'active') ? 'نشط' : 'غير نشط'}</td></tr>`).join('')
    return {
      title: 'قائمة اللاعبين', subtitle: `${players.length} لاعب`,
      body: `
        <div class="pdf-section">
          <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr)">
            <div class="kpi-card"><div class="kpi-label">إجمالي اللاعبين</div><div class="kpi-value">${total}</div></div>
            <div class="kpi-card"><div class="kpi-label">لاعبون نشطون</div><div class="kpi-value">${activeCount}</div></div>
            <div class="kpi-card"><div class="kpi-label">بدون اشتراك نشط</div><div class="kpi-value">${total - activeCount}</div></div>
          </div>
        </div>
        <div class="pdf-section">
          <div class="pdf-section-title">قائمة اللاعبين</div>
          <table>
            <thead><tr><th>#</th><th>الاسم</th><th>الموبايل</th><th>الفرع</th><th>الفئة</th><th>التدريب</th><th>الاشتراكات</th><th>الحالة</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`,
    }
  }

  // â”â” Render â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  return (
    <div className="animate-fade-in" dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <PageHeader
        title={t('players_title')} subtitle={t('players_subtitle')}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {players.length > 0 && <ExportButtons onCSV={buildCSV} onPDF={buildPDF} label={t('players_title')} />}
            <button onClick={() => { cancelForm(); setShowForm(v => !v) }}
              style={{ ...btnPrimary, minHeight: '44px', padding: '0.5rem 1rem' }}>
              <PlusCircle size={15} strokeWidth={2.5} />
              <span style={{ whiteSpace: 'nowrap' }}>{t('players_add')}</span>
            </button>
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid-3col">
        <StatCard title={t('players_total')}  value={total}             icon={Users} color="blue"  />
        <StatCard title="لاعبون نشطون"         value={activeCount}       icon={Users} color="green" subtitle="اشتراك فعÙ‘ال" />
        <StatCard title="بدون اشتراك نشط"      value={total-activeCount} icon={Users} color="muted" />
      </div>

      {/* â”â” Add / Edit player form â”â” */}
      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editId ? 'تعديل بيانات اللاعب' : t('players_add')}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                <Field label={`${t('players_name')} *`}>
                  <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }} placeholder="اسم اللاعب" />
                </Field>
                <Field label={t('players_phone')}>
                  <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }} placeholder="01xxxxxxxxx" dir="ltr" inputMode="tel" />
                </Field>
              </div>

              <Field label={t('players_branch')}>
                <select value={form.branchId} onChange={e => setForm({ ...form, branchId: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}>
                  <option value="">اختر الفرع...</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </Field>

              <div>
                <label style={labelStyle}>{t('players_age_group')}</label>
                <div style={{ display: 'flex', gap: '0.625rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                  {ageGroups.map(ag => {
                    const active = form.ageGroup === ag.key
                    return (
                      <button key={ag.key} type="button"
                        onClick={() => setForm({ ...form, ageGroup: active ? '' : ag.key })}
                        style={{
                          flex: '1 1 0', minWidth: '80px', minHeight: '44px', borderRadius: '10px',
                          border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border-strong)'}`,
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                          color: active ? 'var(--text-on-volt)' : 'var(--text-secondary)',
                          fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.15s',
                        }}>
                        {ag.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label style={labelStyle}>{t('players_training_type')}</label>
                <div style={{ display: 'flex', gap: '0.625rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                  {trainingTypes.map(tt => {
                    const active = form.trainingType === tt.key
                    const price  = lookupPrice(pricing, form.ageGroup, tt.key)
                    return (
                      <button key={tt.key} type="button"
                        onClick={() => setForm({ ...form, trainingType: active ? '' : tt.key })}
                        style={{
                          flex: '1 1 100px', minHeight: '54px', borderRadius: '10px',
                          border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border-strong)'}`,
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                          color: active ? 'var(--text-on-volt)' : 'var(--text-secondary)',
                          fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer', transition: 'all 0.15s',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px',
                        }}>
                        <span>{tt.label}</span>
                        {price !== null && price > 0 && form.ageGroup && (
                          <span style={{ fontSize: '0.7rem', fontWeight: 600, opacity: active ? 0.9 : 0.6 }}>
                            {price.toLocaleString()} ج
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
                {suggestedPrice !== null && (
                  <div style={{
                    marginTop: '0.625rem', padding: '0.6rem 0.875rem', borderRadius: '8px',
                    backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem',
                  }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {t('players_suggested_price')}
                    </span>
                    <span style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--accent-fg)', fontVariantNumeric: 'tabular-nums' }}>
                      {suggestedPrice > 0 ? `${suggestedPrice.toLocaleString()} ج` : ' �'}
                    </span>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                <Field label={t('players_email')}>
                  <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }} placeholder="example@mail.com" dir="ltr" />
                </Field>
                <Field label={t('players_birthdate')}>
                  <input type="date" value={form.birthDate} onChange={e => setForm({ ...form, birthDate: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }} />
                </Field>
              </div>

              <Field label={t('players_notes')}>
                <input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }} placeholder="ملاحظات..." />
              </Field>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="submit" disabled={loading}
                  style={{ ...btnPrimary, minHeight: '44px', flex: '1 1 140px', opacity: loading ? 0.6 : 1 }}>
                  {loading ? 'جاري الحفظ...' : editId ? 'حفظ التعديلات' : 'حفظ اللاعب'}
                </button>
                <button type="button" onClick={cancelForm}
                  style={{ ...btnSecondary, minHeight: '44px', flex: '0 0 auto' }}>إلغاء</button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <div style={{ position: 'relative' }}>
        <Search size={16} strokeWidth={2} style={{
          position: 'absolute', [dir === 'rtl' ? 'right' : 'left']: '0.875rem',
          top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none',
        }} />
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('players_search')}
          style={{ ...inputStyle, [dir === 'rtl' ? 'paddingRight' : 'paddingLeft']: '2.5rem', minHeight: '44px' }} />
      </div>

      {/* Players list */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={17} strokeWidth={2} style={{ color: 'var(--accent-fg)', flexShrink: 0 }} />
              <CardTitle>قائمة اللاعبين</CardTitle>
            </div>
            {players.length > 0 && (
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                {players.length} لاعب
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {players.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1rem', gap: '0.5rem', textAlign: 'center' }}>
              <div style={{ width: '52px', height: '52px', borderRadius: '16px', backgroundColor: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileX size={24} strokeWidth={1.5} color="var(--text-disabled)" />
              </div>
              <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                {query ? 'لا توجد نتائج' : t('players_no_players')}
              </p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {query ? 'جرÙ‘ب بحثاً آخر' : 'أضف لاعباً جديداً بالضغط على الزر أعلاه'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {players.map(p => {
                const latestSub = p.subscriptions[0]
                const isOpen    = expanded === p.id
                const ag        = ageLabel(p.ageGroup)
                const tt        = trainLabel(p.trainingType)
                const isSubForm = subFormFor === p.id

                return (
                  <div key={p.id} style={{
                    borderRadius: '12px', border: '1px solid var(--border-default)',
                    overflow: 'hidden', backgroundColor: isOpen ? 'var(--bg-surface)' : 'transparent',
                  }}>
                    {/* â”â” Player row â”â” */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.875rem 1rem', minHeight: '56px' }}>
                      <div style={{
                        width: '38px', height: '38px', borderRadius: '11px', flexShrink: 0,
                        backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: '0.9rem', fontWeight: 900, color: 'var(--text-on-volt)',
                      }}>
                        {p.name.charAt(0)}
                      </div>
                      <button onClick={() => { setExpanded(isOpen ? null : p.id); if (!isOpen) { loadAddons(p.id); setAddonFormFor(null) } }}
                        style={{ flex: 1, minWidth: 0, textAlign: dir === 'rtl' ? 'right' : 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                        <p style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.name}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '3px', flexWrap: 'wrap' }}>
                          {p.branch && (
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                              <Building2 size={10} strokeWidth={2} />{p.branch.name}
                            </span>
                          )}
                          {ag && <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '1px 6px', borderRadius: '6px', backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-secondary)' }}>{ag}</span>}
                          {tt && <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '1px 6px', borderRadius: '6px', backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-fg)' }}>{tt}</span>}
                          {latestSub && <Badge variant={statusVariant(latestSub.status)}>{statusLabel(latestSub.status)}</Badge>}
                        </div>
                      </button>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
                        <button onClick={() => startEdit(p)} title="تعديل"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: '6px', borderRadius: '6px', minHeight: '36px', minWidth: '36px', alignItems: 'center', justifyContent: 'center' }}>
                          <Pencil size={14} strokeWidth={2} />
                        </button>
                        {superAdmin && (
                          <button onClick={() => deletePlayer(p.id)} title="حذف"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--destructive)', display: 'flex', padding: '6px', borderRadius: '6px', minHeight: '36px', minWidth: '36px', alignItems: 'center', justifyContent: 'center' }}>
                            <Trash2 size={14} strokeWidth={2} />
                          </button>
                        )}
                        <ChevronDown size={16} strokeWidth={2}
                          onClick={() => { setExpanded(isOpen ? null : p.id); if (!isOpen) { loadAddons(p.id); setAddonFormFor(null) } }}
                          style={{ color: 'var(--text-muted)', cursor: 'pointer', transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
                      </div>
                    </div>

                    {/* â”â” Expanded panel â”â” */}
                    {isOpen && (
                      <div style={{ padding: '0 1rem 1rem', borderTop: '1px solid var(--border-default)' }}>
                        {/* Info chips */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.625rem', marginTop: '0.875rem' }}>
                          {p.phone    && <DetailChip icon={Phone}    label="الموبايل"                   value={p.phone}  ltr />}
                          {p.email    && <DetailChip icon={Mail}     label="البريد"                     value={p.email}  ltr />}
                          {p.branch   && <DetailChip icon={Building2} label={t('players_branch')}       value={p.branch.name} />}
                          {ag         && <DetailChip icon={Users}    label={t('players_age_group')}     value={ag} />}
                          {tt         && <DetailChip icon={Dumbbell} label={t('players_training_type')} value={tt} />}
                          {p.birthDate && <DetailChip icon={Calendar} label={t('players_birthdate')}    value={new Date(p.birthDate).toLocaleDateString('ar-EG')} />}
                          <DetailChip icon={ClipboardList} label={t('players_subs')} value={`${p.subscriptions.length} اشتراك`} />
                        </div>

                        {/* â”â” Subscriptions list â”â” */}
                        <div style={{ marginTop: '1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <p style={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                              الاشتراكات
                            </p>
                            <button
                              onClick={() => { setSubFormFor(isSubForm ? null : p.id); setSubForm(emptySubForm()) }}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                                padding: '0.3rem 0.75rem', borderRadius: '8px', fontSize: '0.75rem',
                                fontWeight: 700, border: '1.5px solid var(--accent)',
                                backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-fg)',
                                cursor: 'pointer',
                              }}>
                              <PlusCircle size={13} strokeWidth={2.5} />
                              اشتراك جديد
                            </button>
                          </div>

                          {/* New subscription mini-form */}
                          {isSubForm && (
                            <div style={{
                              backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--accent)',
                              borderRadius: '12px', padding: '1rem', marginBottom: '0.75rem',
                              display: 'flex', flexDirection: 'column', gap: '0.75rem',
                            }}>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem' }}>
                                <div>
                                  <label style={labelStyle}>الفرع *</label>
                                  <select required value={subForm.branchId}
                                    onChange={e => setSubForm({ ...subForm, branchId: e.target.value })}
                                    style={{ ...inputStyle, minHeight: '40px' }}>
                                    <option value="">اختر...</option>
                                    {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                  </select>
                                </div>
                                <div>
                                  <label style={labelStyle}>المبلغ (ج) *</label>
                                  <input type="number" required value={subForm.amount}
                                    onChange={e => setSubForm({ ...subForm, amount: e.target.value })}
                                    style={{ ...inputStyle, minHeight: '40px' }} placeholder="0" inputMode="numeric" />
                                </div>
                                <div style={{ gridColumn: '1/-1' }}>
                                  <label style={labelStyle}>مدة الاشتراك</label>
                                  <select value={subForm.duration}
                                    onChange={e => setSubForm({ ...subForm, duration: e.target.value })}
                                    style={{ ...inputStyle, minHeight: '40px' }}>
                                    <option value="30">شهر (30 يوم)</option>
                                    <option value="90">3 شهور (90 يوم)</option>
                                    <option value="365">سنة (365 يوم)</option>
                                  </select>
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '0.5rem' }}>                              </div>
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button onClick={() => addSubscription(p.id)} disabled={loading}
                                  style={{ ...btnPrimary, minHeight: '40px', flex: 1, fontSize: '0.84rem', opacity: loading ? 0.6 : 1 }}>
                                  <Check size={14} strokeWidth={2.5} /> حفظ الاشتراك
                                </button>
                                <button onClick={() => setSubFormFor(null)}
                                  style={{ ...btnSecondary, minHeight: '40px', flex: '0 0 auto' }}>
                                  <X size={14} strokeWidth={2.5} />
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Subscriptions rows */}
                          {p.subscriptions.length === 0 && !isSubForm && (
                            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>لا توجد اشتراكات</p>
                          )}

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                            {p.subscriptions.map(s => {
                              const isEditing = editingSub === s.id
                              return (
                                <div key={s.id} style={{
                                  borderRadius: '10px', backgroundColor: 'var(--bg-surface-2)',
                                  border: isEditing ? '1.5px solid var(--accent)' : '1px solid var(--border-default)',
                                  overflow: 'hidden',
                                }}>
                                  {/* View mode */}
                                  {!isEditing ? (
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                                      <div style={{ minWidth: 0 }}>
                                        <p style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                                          {s.branch.name}
                                          {s.sessionType && <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginInlineStart: '0.4rem' }}>· {s.sessionType}</span>}
                                        </p>
                                        <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '1px', fontVariantNumeric: 'tabular-nums', direction: 'ltr', textAlign: dir === 'rtl' ? 'right' : 'left' }}>
                                          {new Date(s.startDate).toLocaleDateString('ar-EG')} ← {new Date(s.endDate).toLocaleDateString('ar-EG')}
                                        </p>
                                      </div>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                                        <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--accent-fg)', fontVariantNumeric: 'tabular-nums' }}>
                                          {s.amount.toLocaleString()} ج
                                        </span>
                                        <Badge variant={statusVariant(s.status)}>{statusLabel(s.status)}</Badge>
                                        <button onClick={() => startEditSub(s)} title="تعديل"
                                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}>
                                          <Pencil size={13} strokeWidth={2} />
                                        </button>
                                        {superAdmin && (
                                          <button onClick={() => deleteSub(s.id)} title="حذف"
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--destructive)', padding: '4px', borderRadius: '6px', display: 'flex', alignItems: 'center' }}>
                                            <Trash2 size={13} strokeWidth={2} />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  ) : (
                                    /* Edit mode  � inline */
                                    <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                        <div>
                                          <label style={{ ...labelStyle, fontSize: '0.7rem' }}>الفرع</label>
                                          <select value={subEdit.branchId}
                                            onChange={e => setSubEdit({ ...subEdit, branchId: e.target.value })}
                                            style={{ ...inputStyle, minHeight: '38px', fontSize: '0.84rem' }}>
                                            {branches.map(b => <option key={b.id} value={b.id}>{b.name}{b.year ? ` (${b.year})` : ''}</option>)}
                                          </select>
                                        </div>
                                        <div>
                                          <label style={{ ...labelStyle, fontSize: '0.7rem' }}>المبلغ (ج)</label>
                                          <input type="number" value={subEdit.amount}
                                            onChange={e => setSubEdit({ ...subEdit, amount: e.target.value })}
                                            style={{ ...inputStyle, minHeight: '38px', fontSize: '0.84rem' }} />
                                        </div>
                                        <div>
                                          <label style={{ ...labelStyle, fontSize: '0.7rem' }}>البداية</label>
                                          <input type="date" value={subEdit.startDate}
                                            onChange={e => setSubEdit({ ...subEdit, startDate: e.target.value })}
                                            style={{ ...inputStyle, minHeight: '38px', fontSize: '0.84rem' }} />
                                        </div>
                                        <div>
                                          <label style={{ ...labelStyle, fontSize: '0.7rem' }}>الانتهاء</label>
                                          <input type="date" value={subEdit.endDate}
                                            onChange={e => setSubEdit({ ...subEdit, endDate: e.target.value })}
                                            style={{ ...inputStyle, minHeight: '38px', fontSize: '0.84rem' }} />
                                        </div>
                                        <div>
                                          <label style={{ ...labelStyle, fontSize: '0.7rem' }}>نوع السيشن</label>
                                          <select value={subEdit.sessionType}
                                            onChange={e => setSubEdit({ ...subEdit, sessionType: e.target.value })}
                                            style={{ ...inputStyle, minHeight: '38px', fontSize: '0.84rem' }}>
                                            <option value=""> �</option>
                                            {SESSION_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                                          </select>
                                        </div>
                                        <div>
                                          <label style={{ ...labelStyle, fontSize: '0.7rem' }}>الحالة</label>
                                          <select value={subEdit.status}
                                            onChange={e => setSubEdit({ ...subEdit, status: e.target.value })}
                                            style={{ ...inputStyle, minHeight: '38px', fontSize: '0.84rem' }}>
                                            <option value="active">نشط</option>
                                            <option value="expired">منتهي</option>
                                            <option value="cancelled">ملغي</option>
                                          </select>
                                        </div>
                                      </div>
                                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button onClick={() => saveEditSub(s.id)} disabled={loading}
                                          style={{ ...btnPrimary, minHeight: '36px', flex: 1, fontSize: '0.8rem', opacity: loading ? 0.6 : 1 }}>
                                          <Check size={13} strokeWidth={2.5} /> حفظ
                                        </button>
                                        <button onClick={() => setEditingSub(null)}
                                          style={{ ...btnSecondary, minHeight: '36px', flex: '0 0 auto' }}>
                                          <X size={13} strokeWidth={2} /> إلغاء
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                        {/* Addons section */}
                        <div style={{ marginTop: '1.25rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <p style={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>خدمات وبضائع إضافية</p>
                            <button onClick={() => { setAddonFormFor(addonFormFor === p.id ? null : p.id); setAddonForm({ name: '', price: '', qty: '1' }) }}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.3rem 0.75rem', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, border: '1.5px solid var(--accent)', backgroundColor: 'var(--accent-subtle)', color: 'var(--accent-fg)', cursor: 'pointer' }}>
                              <PlusCircle size={13} strokeWidth={2.5} /> إضافة
                            </button>
                          </div>
                          {addonFormFor === p.id && (
                            <div style={{ backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--accent)', borderRadius: '12px', padding: '0.875rem', marginBottom: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 60px', gap: '0.5rem' }}>
                                <div>
                                  <label style={{ ...labelStyle, fontSize: '0.7rem' }}>البند / الخدمة *</label>
                                  <input required value={addonForm.name} onChange={e => setAddonForm({ ...addonForm, name: e.target.value })}
                                    style={{ ...inputStyle, minHeight: '40px' }} placeholder="مثال: زجاجة مياه قميص..." />
                                </div>
                                <div>
                                  <label style={{ ...labelStyle, fontSize: '0.7rem' }}>السعر (ج)</label>
                                  <input type="number" min="0" value={addonForm.price} onChange={e => setAddonForm({ ...addonForm, price: e.target.value })}
                                    style={{ ...inputStyle, minHeight: '40px' }} placeholder="0" inputMode="numeric" />
                                </div>
                                <div>
                                  <label style={{ ...labelStyle, fontSize: '0.7rem' }}>الكمية</label>
                                  <input type="number" min="1" value={addonForm.qty} onChange={e => setAddonForm({ ...addonForm, qty: e.target.value })}
                                    style={{ ...inputStyle, minHeight: '40px' }} placeholder="1" inputMode="numeric" />
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button onClick={() => addAddon(p.id)} disabled={loading}
                                  style={{ ...btnPrimary, minHeight: '38px', flex: 1, fontSize: '0.84rem', opacity: loading ? 0.6 : 1 }}>
                                  <Check size={13} strokeWidth={2.5} /> حفظ
                                </button>
                                <button onClick={() => setAddonFormFor(null)} style={{ ...btnSecondary, minHeight: '38px', flex: '0 0 auto' }}>
                                  <X size={13} strokeWidth={2} />
                                </button>
                              </div>
                            </div>
                          )}
                          {(addonItems[p.id] ?? []).length === 0 && addonFormFor !== p.id && (
                            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>لا توجد خدمات مضافة</p>
                          )}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            {(addonItems[p.id] ?? []).map(a => (
                              <div key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 0.75rem', borderRadius: '8px', backgroundColor: 'var(--bg-surface-2)', border: '1px solid var(--border-default)' }}>
                                <div>
                                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>{a.name}</span>
                                  {a.qty > 1 && <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginInlineStart: '0.4rem' }}>× {a.qty}</span>}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                  <span style={{ fontWeight: 800, color: 'var(--accent-fg)', fontVariantNumeric: 'tabular-nums', fontSize: '0.9rem' }}>{(a.price * a.qty).toLocaleString()} ج</span>
                                  <button onClick={() => delAddon(a.id, p.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--destructive)', padding: '3px', borderRadius: '5px', display: 'flex', alignItems: 'center' }}>
                                    <Trash2 size={12} strokeWidth={2} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// â”â” Helpers â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  )
}

function DetailChip({ icon: Icon, label, value, ltr }: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; style?: React.CSSProperties }>
  label: string; value: string; ltr?: boolean
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: '0.5rem',
      padding: '0.5rem 0.625rem', borderRadius: '8px',
      backgroundColor: 'var(--bg-surface-2)',
    }}>
      <Icon size={13} strokeWidth={2} style={{ color: 'var(--accent-fg)', flexShrink: 0, marginTop: '1px' }} />
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '1px' }}>{label}</p>
        <p style={{
          fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)',
          direction: ltr ? 'ltr' : undefined, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {value}
        </p>
      </div>
    </div>
  )
}
