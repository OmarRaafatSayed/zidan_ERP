'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  Users, PlusCircle, Search, Phone, Mail,
  Calendar, FileX, ChevronDown, Trash2, Building2,
  Dumbbell, Pencil, Check, X,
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

// ── Constants ─────────────────────────────────────────────────────────────
export const TRAINING_TYPES = ['fitness', 'football', 'pro'] as const
export type TrainingType = typeof TRAINING_TYPES[number]

export interface AgeGroupOption { id: number; key: string; label: string; order: number }
export interface PricingRow {
  ageGroup: string; trainingType: TrainingType; price: number
}

// ── Types ──────────────────────────────────────────────────────────────────
interface Branch { id: number; name: string; year: string | null }

interface Subscription {
  id: number
  branch: { name: string }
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

const statusLabel   = (s: string) => s === 'active' ? 'نشط' : s === 'expired' ? 'منتهي' : 'ملغي'
const statusVariant = (s: string): 'neon' | 'danger' | 'default' =>
  s === 'active' ? 'neon' : s === 'expired' ? 'danger' : 'default'

function lookupPrice(pricing: PricingRow[], ag: string, tt: TrainingType | ''): number | null {
  if (!ag || !tt) return null
  return pricing.find(r => r.ageGroup === ag && r.trainingType === tt)?.price ?? null
}

// ══════════════════════════════════════════════════════════════════════════
export default function PlayersPage() {
  const { t, dir } = useLocale()
  const { admin }  = useAuth()
  const superAdmin = isSuperAdmin(admin)

  const [players,  setPlayers]  = useState<Player[]>([])
  const [total,    setTotal]    = useState(0)
  const [branches, setBranches] = useState<Branch[]>([])
  const [ageGroups,setAgeGroups]= useState<AgeGroupOption[]>([])
  const [pricing,  setPricing]  = useState<PricingRow[]>([])
  const [query,    setQuery]    = useState('')
  const [showForm, setShowForm] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [expanded, setExpanded] = useState<number | null>(null)
  const [editId,   setEditId]   = useState<number | null>(null)

  const emptyForm = () => ({
    name: '', phone: '', email: '', birthDate: '', notes: '',
    branchId: '', ageGroup: '' as string,
    trainingType: '' as TrainingType | '',
  })
  const [form, setForm] = useState(emptyForm())

  // ── Loaders ─────────────────────────────────────────────────────────────
  const load = useCallback((q: string) => {
    fetch(`/api/players?q=${encodeURIComponent(q)}&take=100`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then((d: Player[]) => {
        setPlayers(d)
        if (!q) setTotal(d.length)
      })
      .catch(() => {})
  }, [])

  useEffect(() => { load(query) }, [query, load])

  useEffect(() => {
    fetch('/api/branches')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(setBranches)
      .catch(() => {})
    fetch('/api/pricing-config')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then((d: { ageGroups: AgeGroupOption[]; pricing: PricingRow[] }) => {
        setAgeGroups(d.ageGroups ?? [])
        setPricing(d.pricing ?? [])
      })
      .catch(() => {})
  }, [])

  // ── Form helpers ─────────────────────────────────────────────────────────
  const suggestedPrice = lookupPrice(pricing, form.ageGroup, form.trainingType)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const url    = editId ? `/api/players?id=${editId}` : '/api/players'
    const method = editId ? 'PATCH' : 'POST'
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setLoading(false)
    setShowForm(false)
    setEditId(null)
    setForm(emptyForm())
    load(query)
  }

  function startEdit(p: Player) {
    setForm({
      name: p.name, phone: p.phone ?? '', email: p.email ?? '',
      birthDate: p.birthDate ? p.birthDate.slice(0, 10) : '',
      notes: p.notes ?? '',
      branchId: p.branchId ? String(p.branchId) : '',
      ageGroup: p.ageGroup || '',
      trainingType: (p.trainingType as TrainingType) || '',
    })
    setEditId(p.id)
    setShowForm(true)
    setExpanded(null)
  }

  async function deletePlayer(id: number) {
    if (!confirm('هل أنت متأكد من حذف هذا اللاعب؟')) return
    await fetch(`/api/players?id=${id}`, { method: 'DELETE' })
    load(query)
  }

  function cancelForm() {
    setShowForm(false); setEditId(null); setForm(emptyForm())
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const activeCount = players.filter(p =>
    p.subscriptions.some(s => s.status === 'active')
  ).length

  const ageLabel = (ag: string | null) => {
    if (!ag) return null
    return ageGroups.find(g => g.key === ag)?.label ?? ag
  }
  const trainLabel = (tt: string | null) =>
    tt === 'fitness' ? t('players_train_fitness') : tt === 'football' ? t('players_train_football') : tt === 'pro' ? t('players_train_pro') : null

  // ── Export ────────────────────────────────────────────────────────────────
  function buildCSV(): { sheets: CsvSheet[]; filename: string } {
    return {
      sheets: [{
        name: 'اللاعبون',
        headers: ['الاسم', 'الموبايل', 'الفرع', 'الفئة', 'نوع التدريب', 'عدد الاشتراكات', 'الحالة'],
        rows: players.map(p => [
          p.name, p.phone ?? '',
          p.branch?.name ?? '', ageLabel(p.ageGroup) ?? '',
          trainLabel(p.trainingType) ?? '',
          p.subscriptions.length,
          p.subscriptions.some(s => s.status === 'active') ? 'نشط' : 'غير نشط',
        ]),
      }],
      filename: 'قائمة-اللاعبين',
    }
  }

  function buildPDF(): PdfOptions {
    const rows = players.map((p, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${p.name}</td>
        <td dir="ltr" style="text-align:right">${p.phone ?? '—'}</td>
        <td>${p.branch?.name ?? '—'}</td>
        <td>${ageLabel(p.ageGroup) ?? '—'}</td>
        <td>${trainLabel(p.trainingType) ?? '—'}</td>
        <td>${p.subscriptions.length}</td>
        <td>${p.subscriptions.some(s => s.status === 'active') ? 'نشط' : 'غير نشط'}</td>
      </tr>`).join('')
    const body = `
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
      </div>`
    return { title: 'قائمة اللاعبين', subtitle: `${players.length} لاعب`, body }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="animate-fade-in" dir={dir}
      style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      <PageHeader
        title={t('players_title')}
        subtitle={t('players_subtitle')}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {players.length > 0 && (
              <ExportButtons onCSV={buildCSV} onPDF={buildPDF} label={t('players_title')} />
            )}
            <button
              onClick={() => { cancelForm(); setShowForm(v => !v) }}
              style={{ ...btnPrimary, minHeight: '44px', padding: '0.5rem 1rem' }}
            >
              <PlusCircle size={15} strokeWidth={2.5} />
              <span style={{ whiteSpace: 'nowrap' }}>{t('players_add')}</span>
            </button>
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid-3col">
        <StatCard title={t('players_total')}        value={total}                   icon={Users} color="blue"  />
        <StatCard title="لاعبون نشطون"               value={activeCount}             icon={Users} color="green" subtitle="اشتراك فعّال" />
        <StatCard title="بدون اشتراك نشط"            value={total - activeCount}     icon={Users} color="muted" />
      </div>

      {/* ── Registration / Edit form ── */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editId ? 'تعديل بيانات اللاعب' : t('players_add')}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

              {/* Row 1: Name + Phone */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                <Field label={`${t('players_name')} *`}>
                  <input required value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }} placeholder="اسم اللاعب" />
                </Field>
                <Field label={t('players_phone')}>
                  <input value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }} placeholder="01xxxxxxxxx"
                    dir="ltr" inputMode="tel" />
                </Field>
              </div>

              {/* Row 2: Branch */}
              <Field label={t('players_branch')}>
                <select
                  value={form.branchId}
                  onChange={e => setForm({ ...form, branchId: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                >
                  <option value="">اختر الفرع...</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name}{b.year ? ` (${b.year})` : ''}
                    </option>
                  ))}
                </select>
              </Field>

              {/* Row 3: Age group */}
              <div>
                <label style={labelStyle}>{t('players_age_group')}</label>
                <div style={{ display: 'flex', gap: '0.625rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                  {ageGroups.map(ag => {
                    const active = form.ageGroup === ag.key
                    return (
                      <button
                        key={ag.key} type="button"
                        onClick={() => setForm({ ...form, ageGroup: active ? '' : ag.key })}
                        style={{
                          flex: '1 1 0', minWidth: '80px', minHeight: '44px', borderRadius: '10px',
                          border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border-strong)'}`,
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                          color: active ? 'var(--text-on-volt)' : 'var(--text-secondary)',
                          fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                          transition: 'all 0.15s',
                        }}
                      >
                        {ag.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Row 4: Training type */}
              <div>
                <label style={labelStyle}>{t('players_training_type')}</label>
                <div style={{ display: 'flex', gap: '0.625rem', marginTop: '0.35rem', flexWrap: 'wrap' }}>
                  {TRAINING_TYPES.map(tt => {
                    const active = form.trainingType === tt
                    const price = lookupPrice(pricing, form.ageGroup, tt)
                    return (
                      <button
                        key={tt} type="button"
                        onClick={() => setForm({ ...form, trainingType: active ? '' : tt })}
                        style={{
                          flex: '1 1 100px', minHeight: '54px', borderRadius: '10px',
                          border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border-strong)'}`,
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                          color: active ? 'var(--text-on-volt)' : 'var(--text-secondary)',
                          fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer',
                          transition: 'all 0.15s',
                          display: 'flex', flexDirection: 'column',
                          alignItems: 'center', justifyContent: 'center', gap: '2px',
                        }}
                      >
                        <span>
                          {tt === 'fitness' ? t('players_train_fitness') : tt === 'football' ? t('players_train_football') : t('players_train_pro')}
                        </span>
                        {price !== null && price > 0 && form.ageGroup && (
                          <span style={{
                            fontSize: '0.7rem', fontWeight: 600,
                            opacity: active ? 0.9 : 0.6,
                          }}>
                            {price.toLocaleString()} ج
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>

                {/* Suggested price callout */}
                {suggestedPrice !== null && (
                  <div style={{
                    marginTop: '0.625rem', padding: '0.6rem 0.875rem',
                    borderRadius: '8px',
                    backgroundColor: 'var(--accent-subtle)',
                    border: '1px solid var(--accent-border)',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    gap: '0.5rem',
                  }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {t('players_suggested_price')}
                    </span>
                    <span style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                      {suggestedPrice > 0 ? `${suggestedPrice.toLocaleString()} ج` : '—'}
                    </span>
                  </div>
                )}
                {form.ageGroup && form.trainingType && suggestedPrice === 0 && (
                  <p style={{ marginTop: '0.4rem', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    {t('players_no_price')}
                  </p>
                )}
              </div>

              {/* Row 5: Email + BirthDate */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                <Field label={t('players_email')}>
                  <input type="email" value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }} placeholder="example@mail.com"
                    dir="ltr" />
                </Field>
                <Field label={t('players_birthdate')}>
                  <input type="date" value={form.birthDate}
                    onChange={e => setForm({ ...form, birthDate: e.target.value })}
                    style={{ ...inputStyle, minHeight: '44px' }} />
                </Field>
              </div>

              {/* Row 6: Notes */}
              <Field label={t('players_notes')}>
                <input value={form.notes}
                  onChange={e => setForm({ ...form, notes: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }} placeholder="ملاحظات..." />
              </Field>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="submit" disabled={loading}
                  style={{ ...btnPrimary, minHeight: '44px', flex: '1 1 140px', opacity: loading ? 0.6 : 1 }}>
                  {loading ? 'جاري الحفظ...' : editId ? 'حفظ التعديلات' : 'حفظ اللاعب'}
                </button>
                <button type="button" onClick={cancelForm}
                  style={{ ...btnSecondary, minHeight: '44px', flex: '0 0 auto' }}>
                  إلغاء
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search */}
      <div style={{ position: 'relative' }}>
        <Search size={16} strokeWidth={2}
          style={{ position: 'absolute', [dir === 'rtl' ? 'right' : 'left']: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={t('players_search')}
          style={{ ...inputStyle, [dir === 'rtl' ? 'paddingRight' : 'paddingLeft']: '2.5rem', minHeight: '44px' }}
        />
      </div>

      {/* Players list */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={17} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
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
                {query ? 'جرّب بحثاً آخر' : 'أضف لاعباً جديداً بالضغط على الزر أعلاه'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {players.map(p => {
                const latestSub = p.subscriptions[0]
                const isOpen    = expanded === p.id
                const ag        = ageLabel(p.ageGroup)
                const tt        = trainLabel(p.trainingType)
                return (
                  <div key={p.id} style={{
                    borderRadius: '12px', border: '1px solid var(--border-default)',
                    overflow: 'hidden',
                    backgroundColor: isOpen ? 'var(--bg-surface)' : 'transparent',
                  }}>
                    {/* Row */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.875rem 1rem', minHeight: '56px' }}>
                      {/* Avatar */}
                      <div style={{
                        width: '38px', height: '38px', borderRadius: '11px', flexShrink: 0,
                        backgroundColor: 'var(--accent)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.9rem', fontWeight: 900, color: 'var(--text-on-volt)',
                      }}>
                        {p.name.charAt(0)}
                      </div>

                      {/* Info */}
                      <button
                        onClick={() => setExpanded(isOpen ? null : p.id)}
                        style={{ flex: 1, minWidth: 0, textAlign: dir === 'rtl' ? 'right' : 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      >
                        <p style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.name}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '3px', flexWrap: 'wrap' }}>
                          {p.branch && (
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '2px' }}>
                              <Building2 size={10} strokeWidth={2} />
                              {p.branch.name}
                            </span>
                          )}
                          {ag && (
                            <span style={{
                              fontSize: '0.65rem', fontWeight: 700, padding: '1px 6px', borderRadius: '6px',
                              backgroundColor: 'var(--bg-surface-2)', color: 'var(--text-secondary)',
                            }}>
                              {ag}
                            </span>
                          )}
                          {tt && (
                            <span style={{
                              fontSize: '0.65rem', fontWeight: 700, padding: '1px 6px', borderRadius: '6px',
                              backgroundColor: 'var(--accent-subtle)', color: 'var(--accent)',
                            }}>
                              {tt}
                            </span>
                          )}
                          {latestSub && (
                            <Badge variant={statusVariant(latestSub.status)}>
                              {statusLabel(latestSub.status)}
                            </Badge>
                          )}
                        </div>
                      </button>

                      {/* Actions */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
                        <button
                          onClick={() => startEdit(p)}
                          title="تعديل"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: '6px', borderRadius: '6px', minHeight: '36px', minWidth: '36px', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Pencil size={14} strokeWidth={2} />
                        </button>
                        {superAdmin && (
                          <button
                            onClick={() => deletePlayer(p.id)}
                            title="حذف"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--destructive)', display: 'flex', padding: '6px', borderRadius: '6px', minHeight: '36px', minWidth: '36px', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <Trash2 size={14} strokeWidth={2} />
                          </button>
                        )}
                        <ChevronDown
                          size={16} strokeWidth={2}
                          onClick={() => setExpanded(isOpen ? null : p.id)}
                          style={{
                            color: 'var(--text-muted)', cursor: 'pointer',
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.2s',
                          }}
                        />
                      </div>
                    </div>

                    {/* Expanded details */}
                    {isOpen && (
                      <div style={{ padding: '0 1rem 1rem', borderTop: '1px solid var(--border-default)' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.625rem', marginTop: '0.875rem' }}>
                          {p.phone && <DetailChip icon={Phone} label="الموبايل" value={p.phone} ltr />}
                          {p.email && <DetailChip icon={Mail}  label="البريد"   value={p.email} ltr />}
                          {p.branch && <DetailChip icon={Building2} label={t('players_branch')} value={p.branch.name} />}
                          {ag && <DetailChip icon={Users}    label={t('players_age_group')}     value={ag} />}
                          {tt && <DetailChip icon={Dumbbell} label={t('players_training_type')} value={tt} />}
                          {p.birthDate && (
                            <DetailChip icon={Calendar} label={t('players_birthdate')}
                              value={new Date(p.birthDate).toLocaleDateString('ar-EG')} />
                          )}
                          <DetailChip icon={Users} label={t('players_subs')} value={`${p.subscriptions.length} اشتراك`} />
                        </div>

                        {p.subscriptions.length > 0 && (
                          <div style={{ marginTop: '0.875rem' }}>
                            <p style={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                              {t('players_subs')}
                            </p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                              {p.subscriptions.map(s => (
                                <div key={s.id} style={{
                                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                  padding: '0.6rem 0.75rem', borderRadius: '8px',
                                  backgroundColor: 'var(--bg-surface-2)', gap: '0.5rem', flexWrap: 'wrap',
                                }}>
                                  <div style={{ minWidth: 0 }}>
                                    <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                                      {s.branch.name}
                                      {s.sessionType && (
                                        <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginInlineStart: '0.4rem' }}>· {s.sessionType}</span>
                                      )}
                                    </p>
                                    <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '1px', fontVariantNumeric: 'tabular-nums', direction: 'ltr', textAlign: dir === 'rtl' ? 'right' : 'left' }}>
                                      {new Date(s.startDate).toLocaleDateString('ar-EG')} ←{' '}
                                      {new Date(s.endDate).toLocaleDateString('ar-EG')}
                                    </p>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                                    <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                                      {s.amount.toLocaleString()} ج
                                    </span>
                                    <Badge variant={statusVariant(s.status)}>
                                      {statusLabel(s.status)}
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {p.notes && (
                          <p style={{ marginTop: '0.75rem', fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic', borderTop: '1px solid var(--border-default)', paddingTop: '0.5rem' }}>
                            {p.notes}
                          </p>
                        )}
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

// ── Shared micro-components ───────────────────────────────────────────────
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
        {label}
      </label>
      {children}
    </div>
  )
}

function DetailChip({ icon: Icon, label, value, ltr }: {
  icon: typeof Users; label: string; value: string; ltr?: boolean
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: '0.5rem',
      padding: '0.5rem 0.625rem', borderRadius: '8px',
      backgroundColor: 'var(--bg-surface-2)',
    }}>
      <Icon size={13} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: '1px' }} />
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '1px' }}>{label}</p>
        <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', direction: ltr ? 'ltr' : undefined, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {value}
        </p>
      </div>
    </div>
  )
}
