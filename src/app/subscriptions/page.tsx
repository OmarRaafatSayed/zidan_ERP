'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  ClipboardList, PlusCircle, ChevronDown, FileX,
  Settings2, Check, Dumbbell, X, Pencil, Trash2, Plus, Users,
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

/* ï¿½âï¿½ï¿½âï¿½ Types ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ */
interface Branch { id: number; name: string; ageGroups: BranchAgeGroupItem[] }
interface BranchAgeGroupItem { ageGroupKey: string; label: string; labelEn: string }
interface TrainingType { id: number; key: string; label: string; order: number }
interface AgeGroup { id: number; key: string; label: string; labelEn: string; order: number }
interface Subscription {
  id: number
  player: { name: string; phone: string | null }
  branch: { name: string }
  trainingType: string | null
  amount: number; startDate: string; endDate: string; status: string
}

type PageTab = 'subscriptions' | 'training' | 'ageGroups'
type BadgeVar = 'neon' | 'danger' | 'default'
const sv = (s: string): BadgeVar => s === 'active' ? 'neon' : s === 'expired' ? 'danger' : 'default'
const sl = (s: string) => s === 'active' ? 'ÙØ´Ø·' : s === 'expired' ? 'ï¿½â¦ÙØªÙÙ' : 'ï¿½â¦ÙØºÙ'
const trainingLabel = (key: string | null, types: TrainingType[]) =>
  types.find(t => t.key === key)?.label ?? key ?? 'ï¿½â'

/* ï¿½âï¿½ï¿½âï¿½ Toggle ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ï¿½âï¿½ */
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

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
export default function SubscriptionsPage() {
  const [pageTab, setPageTab] = useState<PageTab>('subscriptions')

  const [branches,      setBranches]      = useState<Branch[]>([])
  const [trainingTypes, setTrainingTypes] = useState<TrainingType[]>([])
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [showForm,      setShowForm]      = useState(false)
  const [playerSearch,  setPlayerSearch]  = useState('')
  const [selectedPlayer,setSelectedPlayer]= useState<PlayerResult | null>(null)
  const [filterBranch,  setFilterBranch]  = useState('')
  const [loading,       setLoading]       = useState(false)
  const [form, setForm] = useState({
    playerId: '', branchId: '', ageGroupKey: '', amount: '', duration: '30', notes: '',
  })

  /* Training types CRUD */
  const [ttShowForm,   setTtShowForm]   = useState(false)
  const [ttEditId,     setTtEditId]     = useState<number | null>(null)
  const [ttLabel,      setTtLabel]      = useState('')
  const [ttSubmitting, setTtSubmitting] = useState(false)

  /* Age groups CRUD */
  const [ageGroups,     setAgeGroups]     = useState<AgeGroup[]>([])
  const [agShowForm,    setAgShowForm]    = useState(false)
  const [agEditId,      setAgEditId]      = useState<number | null>(null)
  const [agLabel,       setAgLabel]       = useState('')
  const [agLabelEn,     setAgLabelEn]     = useState('')
  const [agSubmitting,  setAgSubmitting]  = useState(false)

  /* Settings */
  const [settings,      setSettings]      = useState<SystemSettings>(loadSettings)
  const [settingsSaved, setSettingsSaved] = useState(false)
  function updateSetting<K extends keyof SystemSettings>(key: K, val: SystemSettings[K]) {
    setSettings(s => ({ ...s, [key]: val })); setSettingsSaved(false)
  }
  function handleSettingsSave() {
    saveSettings(settings); setSettingsSaved(true)
    setTimeout(() => setSettingsSaved(false), 2500)
  }

  const selectedBranchAgeGroups =
    branches.find(b => String(b.id) === form.branchId)?.ageGroups ?? []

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

  function loadAgeGroups() {
    fetch('/api/age-groups').then(r => r.json())
      .then((d: AgeGroup[]) => setAgeGroups(Array.isArray(d) ? d : []))
      .catch(() => {})
  }

  useEffect(() => {
    loadBranches(); loadSubs(); loadTrainingTypes(); loadAgeGroups()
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

  const resetForm = () => {
    setForm({ playerId: '', branchId: '', ageGroupKey: '', amount: '', duration: '30', notes: '' })
    setPlayerSearch(''); setSelectedPlayer(null)
  }

  async function submitSub(e: React.FormEvent) {
    e.preventDefault(); setLoading(true)
    const start = new Date()
    const end   = new Date(start)
    end.setDate(end.getDate() + parseInt(form.duration || '30'))
    await fetch('/api/subscriptions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        startDate: start.toISOString().split('T')[0],
        endDate:   end.toISOString().split('T')[0],
      }),
    })
    setLoading(false); setShowForm(false); resetForm(); loadSubs()
  }

  /* Training type handlers */
  function startAddTt()  { setTtEditId(null); setTtLabel(''); setTtShowForm(true) }
  function startEditTt(tt: TrainingType) { setTtEditId(tt.id); setTtLabel(tt.label); setTtShowForm(true) }
  function resetTtForm() { setTtShowForm(false); setTtEditId(null); setTtLabel('') }

  async function submitTt() {
    if (!ttLabel.trim()) return
    setTtSubmitting(true)
    if (ttEditId) {
      await fetch('/api/training-types', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: ttEditId, label: ttLabel }),
      })
    } else {
      await fetch('/api/training-types', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: ttLabel }),
      })
    }
    setTtSubmitting(false); resetTtForm(); loadTrainingTypes()
  }

  async function deleteTt(tt: TrainingType) {
    if (!confirm(`Ø­Ø°Ù "${tt.label}"Ø`)) return
    await fetch('/api/training-types', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: tt.id }),
    })
    loadTrainingTypes()
  }

  /* Age group handlers */
  function startAddAg()  { setAgEditId(null); setAgLabel(''); setAgLabelEn(''); setAgShowForm(true) }
  function startEditAg(ag: AgeGroup) { setAgEditId(ag.id); setAgLabel(ag.label); setAgLabelEn(ag.labelEn ?? ''); setAgShowForm(true) }
  function resetAgForm() { setAgShowForm(false); setAgEditId(null); setAgLabel(''); setAgLabelEn('') }

  async function submitAg() {
    if (!agLabel.trim()) return
    setAgSubmitting(true)
    if (agEditId) {
      await fetch('/api/age-groups', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: agEditId, label: agLabel, labelEn: agLabelEn }),
      })
    } else {
      await fetch('/api/age-groups', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: agLabel, labelEn: agLabelEn }),
      })
    }
    setAgSubmitting(false); resetAgForm(); loadAgeGroups()
  }

  async function deleteAg(ag: AgeGroup) {
    if (!confirm(`Ø­Ø°Ù "${ag.label}"Ø`)) return
    await fetch('/api/age-groups', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: ag.id }),
    })
    loadAgeGroups()
  }

  const exportBtn = subscriptions.length > 0 ? (
    <ExportButtons
      label="Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª"
      onCSV={() => ({
        sheets: [{
          name: 'Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª',
          headers: ['Ø§ÙÙØ§Ø¹Ø¨', 'Ø§Ùï¿½â¦ÙØ¨Ø§ÙÙ', 'Ø§ÙÙØ±Ø¹', 'Ø§Ùï¿½â¦Ø¨ÙØº (Ø¬)', 'Ø§ÙØ¨Ø¯Ø§ÙØ©', 'Ø§ÙØ§ÙØªÙØ§Ø¡', 'Ø§ÙØ­Ø§ÙØ©'],
          rows: subscriptions.map(s => [
            s.player.name, s.player.phone ?? '', s.branch.name,
            fmt(s.amount), fmtDate(s.startDate), fmtDate(s.endDate), sl(s.status),
          ]),
        } as CsvSheet],
        filename: 'Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª',
      })}
      onPDF={() => {
        const total = subscriptions.reduce((s, x) => s + x.amount, 0)
        return {
          title: 'Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª',
          body: `<div class="pdf-section"><table>
            <thead><tr><th>#</th><th>Ø§ÙÙØ§Ø¹Ø¨</th><th>Ø§ÙÙØ±Ø¹</th><th>Ø§Ùï¿½â¦Ø¨ÙØº</th><th>Ø§ÙØ¨Ø¯Ø§ÙØ©</th><th>Ø§ÙØ§ÙØªÙØ§Ø¡</th><th>Ø§ÙØ­Ø§ÙØ©</th></tr></thead>
            <tbody>${subscriptions.map((s, i) => `<tr><td>${i+1}</td><td>${s.player.name}</td><td>${s.branch.name}</td><td>${fmt(s.amount)} Ø¬</td><td>${fmtDate(s.startDate)}</td><td>${fmtDate(s.endDate)}</td><td>${sl(s.status)}</td></tr>`).join('')}</tbody>
            <tr class="total-row"><td colspan="3">Ø§ÙØ¥Ø¬ï¿½â¦Ø§ÙÙ</td><td>${fmt(total)} Ø¬</td><td colspan="3"></td></tr>
          </table></div>`,
        } as PdfOptions
      }}
    />
  ) : null

  const tabs: { key: PageTab; label: string; icon: React.ElementType }[] = [
    { key: 'subscriptions', label: 'Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª',    icon: ClipboardList },
    { key: 'training',      label: 'Ø£ÙÙØ§Ø¹ Ø§ÙØªØ¯Ø±ÙØ¨', icon: Dumbbell },
    { key: 'ageGroups',     label: 'Ø§ÙÙØ¦Ø§Øª Ø§ÙØ¹ï¿½â¦Ø±ÙØ©', icon: Users },
  ]

  return (
    <div className="animate-fade-in" dir="rtl" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      <PageHeader title="Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª ÙØ§ÙØªØ¯Ø±ÙØ¨Ø§Øª" subtitle="Ø¥Ø¯Ø§Ø±Ø© Ø§Ø´ØªØ±Ø§ÙØ§Øª Ø§ÙÙØ§Ø¹Ø¨ÙÙ ÙØ£ÙÙØ§Ø¹ Ø§ÙØªØ¯Ø±ÙØ¨" />

      {/* Tab strip */}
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

      {/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ TAB: Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */}
      {pageTab === 'subscriptions' && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                <ClipboardList size={15} strokeWidth={2} style={{ position: 'absolute', right: '0.75rem', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <ChevronDown size={13} strokeWidth={2.5} style={{ position: 'absolute', left: '0.65rem', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)}
                  style={{ ...selectStyle, paddingRight: '2.25rem', paddingLeft: '2rem', minHeight: '44px' }}>
                  <option value="">ÙÙ Ø§ÙÙØ±ÙØ¹</option>
                  {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{subscriptions.length} Ø§Ø´ØªØ±Ø§Ù</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {exportBtn}
              <button onClick={() => { setShowForm(v => !v); if (showForm) resetForm() }}
                style={{ ...btnPrimary, padding: '0.5rem 1rem', minHeight: '44px' }}>
                {showForm
                  ? <><X size={15} strokeWidth={2.5} /><span>Ø¥ÙØºØ§Ø¡</span></>
                  : <><PlusCircle size={15} strokeWidth={2.5} /><span style={{ whiteSpace: 'nowrap' }}>Ø§Ø´ØªØ±Ø§Ù Ø¬Ø¯ÙØ¯</span></>}
              </button>
            </div>
          </div>

          {showForm && (
            <Card>
              <CardHeader>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ClipboardList size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  <CardTitle>ØªØ³Ø¬ÙÙ Ø§Ø´ØªØ±Ø§Ù Ø¬Ø¯ÙØ¯</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitSub} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  <SmartSearch
                    label="Ø§ÙÙØ§Ø¹Ø¨"
                    placeholder="Ø§Ø¨Ø­Ø« Ø¨Ø§ÙØ§Ø³ï¿½â¦ Ø£Ù Ø§Ùï¿½â¦ÙØ¨Ø§ÙÙ..."
                    value={playerSearch}
                    onChange={v => { setPlayerSearch(v); if (selectedPlayer) { setSelectedPlayer(null); setForm(f => ({ ...f, playerId: '' })) } }}
                    onSelect={p => { setSelectedPlayer(p); setPlayerSearch(p.name + (p.phone ? '  Â·  ' + p.phone : '')); setForm(f => ({ ...f, playerId: String(p.id) })) }}
                    onClear={() => { setSelectedPlayer(null); setPlayerSearch(''); setForm(f => ({ ...f, playerId: '' })) }}
                    confirmed={!!selectedPlayer}
                    hint="Ø§ÙØªØ¨ Ø­Ø±ÙÙÙ Ø¹ÙÙ Ø§ÙØ£ÙÙ ÙÙØ¨Ø­Ø«"
                  />
                  <div className="form-grid">
                    <div>
                      <label style={labelStyle}>Ø§ÙÙØ±Ø¹</label>
                      <select required value={form.branchId}
                        onChange={e => setForm({ ...form, branchId: e.target.value, ageGroupKey: '' })}
                        style={{ ...inputStyle, minHeight: '44px' }}>
                        <option value="">Ø§Ø®ØªØ± Ø§ÙÙØ±Ø¹...</option>
                        {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Ø§ÙÙØ¦Ø© Ø§ÙØ¹ï¿½â¦Ø±ÙØ©</label>
                      <select value={form.ageGroupKey}
                        onChange={e => setForm({ ...form, ageGroupKey: e.target.value })}
                        style={{ ...inputStyle, minHeight: '44px' }}
                        disabled={!form.branchId || selectedBranchAgeGroups.length === 0}>
                        <option value="">{!form.branchId ? 'Ø§Ø®ØªØ± Ø§ÙÙØ±Ø¹ Ø£ÙÙØ§Ù...' : selectedBranchAgeGroups.length === 0 ? 'ÙØ§ ØªÙØ¬Ø¯ ÙØ¦Ø§Øª' : 'Ø§Ø®ØªØ± Ø§ÙÙØ¦Ø©...'}</option>
                        {selectedBranchAgeGroups.map(ag => (
                          <option key={ag.ageGroupKey} value={ag.ageGroupKey}>
                            {ag.label}{ag.labelEn ? ` (${ag.labelEn})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Ø§Ùï¿½â¦Ø¨ÙØº (Ø¬)</label>
                      <input required type="number" min="0" value={form.amount}
                        onChange={e => setForm({ ...form, amount: e.target.value })}
                        style={{ ...inputStyle, minHeight: '44px' }} placeholder="0" inputMode="numeric" />
                    </div>
                    <div>
                      <label style={labelStyle}>ï¿½â¦Ø¯Ø© Ø§ÙØ§Ø´ØªØ±Ø§Ù</label>
                      <select value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })}
                        style={{ ...inputStyle, minHeight: '44px' }}>
                        <option value="30">Ø´ÙØ± (30 ÙÙï¿½â¦)</option>
                        <option value="90">3 Ø´ÙÙØ± (90 ÙÙï¿½â¦)</option>
                        <option value="365">Ø³ÙØ© (365 ÙÙï¿½â¦)</option>
                      </select>
                    </div>
                    <div style={{ gridColumn: '1/-1' }}>
                      <label style={labelStyle}>ï¿½â¦ÙØ§Ø­Ø¸Ø§Øª</label>
                      <input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
                        style={{ ...inputStyle, minHeight: '44px' }} placeholder="ï¿½â¦ÙØ§Ø­Ø¸Ø§Øª..." />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <button type="submit" disabled={loading || !form.playerId}
                      style={{ ...btnPrimary, minHeight: '44px', flex: '1 1 140px', opacity: (loading || !form.playerId) ? 0.5 : 1 }}>
                      {loading ? 'Ø¬Ø§Ø±Ù Ø§ÙØ­ÙØ¸...' : 'ØªØ³Ø¬ÙÙ Ø§ÙØ§Ø´ØªØ±Ø§Ù'}
                    </button>
                    <button type="button" onClick={() => { setShowForm(false); resetForm() }}
                      style={{ ...btnSecondary, minHeight: '44px', flex: '0 0 auto' }}>Ø¥ÙØºØ§Ø¡</button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            {subscriptions.length > 0 && (
              <CardHeader>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <CardTitle>ÙØ§Ø¦ï¿½â¦Ø© Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª</CardTitle>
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
                  <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)' }}>ÙØ§ ØªÙØ¬Ø¯ Ø§Ø´ØªØ±Ø§ÙØ§Øª</p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: '220px', lineHeight: 1.5 }}>Ø³Ø¬ï¿½âÙ Ø§Ø´ØªØ±Ø§ÙØ§Ù Ø¬Ø¯ÙØ¯Ø§Ù Ø¨Ø§ÙØ¶ØºØ· Ø¹ÙÙ Â«Ø§Ø´ØªØ±Ø§Ù Ø¬Ø¯ÙØ¯Â»</p>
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
                          {['Ø§ÙÙØ§Ø¹Ø¨', 'Ø§ÙÙØ±Ø¹', 'Ø§Ùï¿½â¦Ø¨ÙØº', 'Ø§ÙØ¨Ø¯Ø§ÙØ©', 'Ø§ÙØ§ÙØªÙØ§Ø¡', 'Ø§ÙØ­Ø§ÙØ©'].map(h => (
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
                            <td style={{ padding: '0.75rem 0.5rem', fontWeight: 800, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{s.amount.toLocaleString()} Ø¬</td>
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

          <Card>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Settings2 size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <CardTitle>Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={labelStyle}>ï¿½â¦Ø¯Ø© Ø§ÙØ§Ø´ØªØ±Ø§Ù Ø§ÙØ§ÙØªØ±Ø§Ø¶ÙØ©</label>
                  <select value={settings.defaultSubDays} onChange={e => updateSetting('defaultSubDays', parseInt(e.target.value))} style={{ ...inputStyle, minHeight: '44px' }}>
                    <option value={30}>Ø´ÙØ± (30 ÙÙï¿½â¦)</option>
                    <option value={90}>3 Ø´ÙÙØ± (90 ÙÙï¿½â¦)</option>
                    <option value={365}>Ø³ÙØ© (365 ÙÙï¿½â¦)</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>ØªØ­Ø°ÙØ± ÙØ±Ø¨ Ø§ÙØ§ÙØªÙØ§Ø¡ (Ø£ÙØ§ï¿½â¦)</label>
                  <input type="number" min={0} value={settings.expiryWarnDays} onChange={e => updateSetting('expiryWarnDays', parseInt(e.target.value) || 7)} style={{ ...inputStyle, minHeight: '44px' }} dir="ltr" />
                </div>
                <div>
                  <label style={labelStyle}>Ø£ÙØ§ï¿½â¦ Ø§ÙØ³ï¿½â¦Ø§Ø­ Ø¨Ø¹Ø¯ Ø§ÙØ§ÙØªÙØ§Ø¡</label>
                  <input type="number" min={0} value={settings.graceDays} onChange={e => updateSetting('graceDays', parseInt(e.target.value) || 0)} style={{ ...inputStyle, minHeight: '44px' }} dir="ltr" />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--bg-surface)' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>ØªÙØ¹ÙÙ QR Code ÙÙØ­Ø¶ÙØ±</span>
                  <Toggle on={settings.enableQR} onChange={v => updateSetting('enableQR', v)} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--bg-surface)' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>ØªÙØ¹ÙÙ ÙØ¸Ø§ï¿½â¦ Ø§ÙØ¥Ø­Ø§ÙØ© ÙÙØ²ÙØ§Ø±</span>
                  <Toggle on={settings.enableReferral} onChange={v => updateSetting('enableReferral', v)} />
                </div>
              </div>
              <button onClick={handleSettingsSave} style={{
                ...btnPrimary, minHeight: '44px',
                ...(settingsSaved ? { backgroundColor: 'var(--status-success-bg)', color: 'var(--status-success-text)', border: '1.5px solid var(--status-success-text)' } : {}),
              }}>
                {settingsSaved ? <><Check size={15} strokeWidth={2.5} /> Øªï¿½â¦ Ø§ÙØ­ÙØ¸</> : 'Ø­ÙØ¸ Ø§ÙØ¥Ø¹Ø¯Ø§Ø¯Ø§Øª'}
              </button>
            </CardContent>
          </Card>
        </>
      )}

      {/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ TAB: Ø£ÙÙØ§Ø¹ Ø§ÙØªØ¯Ø±ÙØ¨ ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */}
      {pageTab === 'training' && (
        <Card>
          <CardHeader>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Dumbbell size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <CardTitle>Ø£ÙÙØ§Ø¹ Ø§ÙØªØ¯Ø±ÙØ¨</CardTitle>
              </div>
              {!ttShowForm && (
                <button onClick={startAddTt} style={{ ...btnPrimary, padding: '0.45rem 0.875rem', fontSize: '0.84rem' }}>
                  <Plus size={14} strokeWidth={2.5} /> Ø¥Ø¶Ø§ÙØ© ÙÙØ¹
                </button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {ttShowForm && (
              <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '12px', padding: '1rem', marginBottom: '1rem', border: '1px solid var(--border-default)' }}>
                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={labelStyle}>Ø§Ø³ï¿½â¦ ÙÙØ¹ Ø§ÙØªØ¯Ø±ÙØ¨ *</label>
                  <input
                    value={ttLabel}
                    onChange={e => setTtLabel(e.target.value)}
                    placeholder="ï¿½â¦Ø«Ø§Ù: ÙØªÙØ³Ø ÙÙØ±Ø©Ø Ø³Ø¨Ø§Ø­Ø©..."
                    style={{ ...inputStyle, minHeight: '44px' }}
                    dir="rtl"
                    autoFocus
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={submitTt} disabled={ttSubmitting || !ttLabel.trim()}
                    style={{ ...btnPrimary, padding: '0.5rem 1rem', opacity: (ttSubmitting || !ttLabel.trim()) ? 0.6 : 1 }}>
                    <Check size={14} strokeWidth={2.5} />
                    {ttSubmitting ? 'Ø¬Ø§Ø±Ù Ø§ÙØ­ÙØ¸...' : ttEditId ? 'Ø­ÙØ¸ Ø§ÙØªØ¹Ø¯ÙÙ' : 'Ø¥Ø¶Ø§ÙØ©'}
                  </button>
                  <button onClick={resetTtForm} style={{ ...btnSecondary, padding: '0.5rem 1rem' }}>
                    <X size={14} strokeWidth={2} /> Ø¥ÙØºØ§Ø¡
                  </button>
                </div>
              </div>
            )}

            {trainingTypes.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1rem', gap: '0.625rem', textAlign: 'center' }}>
                <div style={{ width: '52px', height: '52px', borderRadius: '16px', backgroundColor: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Dumbbell size={24} strokeWidth={1.5} color="var(--text-disabled)" />
                </div>
                <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)' }}>ÙØ§ ØªÙØ¬Ø¯ Ø£ÙÙØ§Ø¹ ØªØ¯Ø±ÙØ¨</p>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: '240px', lineHeight: 1.5 }}>Ø£Ø¶Ù Ø£ÙÙØ§Ø¹ Ø§ÙØªØ¯Ø±ÙØ¨ Ø§Ùï¿½â¦ØªØ§Ø­Ø© ÙÙ Ø§ÙØ£ÙØ§Ø¯Ùï¿½â¦ÙØ©</p>
                <button onClick={startAddTt} style={{ ...btnPrimary, marginTop: '0.5rem', minHeight: '44px' }}>
                  <Plus size={14} strokeWidth={2.5} /> Ø¥Ø¶Ø§ÙØ© ÙÙØ¹ ØªØ¯Ø±ÙØ¨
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
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{tt.label}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0 }}>
                      <button onClick={() => startEditTt(tt)}
                        style={{ ...btnSecondary, padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}>
                        <Pencil size={13} strokeWidth={2} /> ØªØ¹Ø¯ÙÙ
                      </button>
                      <button onClick={() => deleteTt(tt)} style={btnDestructive} title="Ø­Ø°Ù">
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

      {/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ TAB: Ø§ÙÙØ¦Ø§Øª Ø§ÙØ¹ï¿½â¦Ø±ÙØ© ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */}
      {pageTab === 'ageGroups' && (
        <Card>
          <CardHeader>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Users size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <CardTitle>Ø§ÙÙØ¦Ø§Øª Ø§ÙØ¹ï¿½â¦Ø±ÙØ©</CardTitle>
              </div>
              {!agShowForm && (
                <button onClick={startAddAg} style={{ ...btnPrimary, padding: '0.45rem 0.875rem', fontSize: '0.84rem' }}>
                  <Plus size={14} strokeWidth={2.5} /> Ø¥Ø¶Ø§ÙØ© ÙØ¦Ø©
                </button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {agShowForm && (
              <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '12px', padding: '1rem', marginBottom: '1rem', border: '1px solid var(--border-default)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={labelStyle}>Ø§ÙØ§Ø³ï¿½â¦ Ø¨Ø§ÙØ¹Ø±Ø¨Ù *</label>
                    <input
                      value={agLabel}
                      onChange={e => setAgLabel(e.target.value)}
                      placeholder="ï¿½â¦Ø«Ø§Ù: ÙØ§Ø´Ø¦ÙÙØ Ø´Ø¨Ø§Ø¨Ø ÙØ¨Ø§Ø±..."
                      style={{ ...inputStyle, minHeight: '44px' }}
                      dir="rtl"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Ø§ÙØ§Ø³ï¿½â¦ Ø¨Ø§ÙØ¥ÙØ¬ÙÙØ²Ù</label>
                    <input
                      value={agLabelEn}
                      onChange={e => setAgLabelEn(e.target.value)}
                      placeholder="e.g. Juniors, Seniors..."
                      style={{ ...inputStyle, minHeight: '44px' }}
                      dir="ltr"
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={submitAg} disabled={agSubmitting || !agLabel.trim()}
                    style={{ ...btnPrimary, padding: '0.5rem 1rem', opacity: (agSubmitting || !agLabel.trim()) ? 0.6 : 1 }}>
                    <Check size={14} strokeWidth={2.5} />
                    {agSubmitting ? 'Ø¬Ø§Ø±Ù Ø§ÙØ­ÙØ¸...' : agEditId ? 'Ø­ÙØ¸ Ø§ÙØªØ¹Ø¯ÙÙ' : 'Ø¥Ø¶Ø§ÙØ©'}
                  </button>
                  <button onClick={resetAgForm} style={{ ...btnSecondary, padding: '0.5rem 1rem' }}>
                    <X size={14} strokeWidth={2} /> Ø¥ÙØºØ§Ø¡
                  </button>
                </div>
              </div>
            )}

            {ageGroups.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1rem', gap: '0.625rem', textAlign: 'center' }}>
                <div style={{ width: '52px', height: '52px', borderRadius: '16px', backgroundColor: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Users size={24} strokeWidth={1.5} color="var(--text-disabled)" />
                </div>
                <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)' }}>ÙØ§ ØªÙØ¬Ø¯ ÙØ¦Ø§Øª Ø¹ï¿½â¦Ø±ÙØ©</p>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: '240px', lineHeight: 1.5 }}>Ø£Ø¶Ù Ø§ÙÙØ¦Ø§Øª Ø§ÙØ¹ï¿½â¦Ø±ÙØ© Ø§Ùï¿½â¦ØªØ§Ø­Ø© ÙÙ Ø§ÙØ£ÙØ§Ø¯Ùï¿½â¦ÙØ©</p>
                <button onClick={startAddAg} style={{ ...btnPrimary, marginTop: '0.5rem', minHeight: '44px' }}>
                  <Plus size={14} strokeWidth={2.5} /> Ø¥Ø¶Ø§ÙØ© ÙØ¦Ø© Ø¹ï¿½â¦Ø±ÙØ©
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {ageGroups.map(ag => (
                  <div key={ag.id} style={{
                    display: 'flex', alignItems: 'center', gap: '1rem',
                    padding: '0.875rem 1rem', borderRadius: '12px',
                    backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)',
                  }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{ag.label}</p>
                      {ag.labelEn && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', direction: 'ltr', textAlign: 'right' }}>{ag.labelEn}</p>}
                    </div>
                    <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0 }}>
                      <button onClick={() => startEditAg(ag)}
                        style={{ ...btnSecondary, padding: '0.4rem 0.75rem', fontSize: '0.78rem' }}>
                        <Pencil size={13} strokeWidth={2} /> ØªØ¹Ø¯ÙÙ
                      </button>
                      <button onClick={() => deleteAg(ag)} style={btnDestructive} title="Ø­Ø°Ù">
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

function SubscriptionCard({ sub: s, trainingTypes }: { sub: Subscription; trainingTypes: TrainingType[] }) {
  return (
    <div style={{ padding: '0.875rem', borderRadius: '12px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.player.name}</p>
          {s.player.phone && <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', direction: 'ltr', textAlign: 'right', marginTop: '1px' }}>{s.player.phone}</p>}
        </div>
        <Badge variant={s.status === 'active' ? 'neon' : s.status === 'expired' ? 'danger' : 'default'}>
          {s.status === 'active' ? 'ÙØ´Ø·' : s.status === 'expired' ? 'ï¿½â¦ÙØªÙÙ' : 'ï¿½â¦ÙØºÙ'}
        </Badge>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ padding: '0.15rem 0.5rem', borderRadius: '6px', backgroundColor: 'var(--accent-subtle)', fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent)' }}>
          {s.branch.name}
        </span>
        {s.trainingType && (
          <span style={{ padding: '0.15rem 0.5rem', borderRadius: '6px', backgroundColor: 'var(--bg-surface-2)', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
            {trainingLabel(s.trainingType, trainingTypes)}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', direction: 'ltr' }}>
          {new Date(s.startDate).toLocaleDateString('ar-EG')}
          <span style={{ color: 'var(--text-disabled)', margin: '0 0.25rem' }}>ï¿½â</span>
          {new Date(s.endDate).toLocaleDateString('ar-EG')}
        </span>
        <span style={{ fontWeight: 900, fontSize: '0.95rem', color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
          {s.amount.toLocaleString()} Ø¬
        </span>
      </div>
    </div>
  )
}
