'use client'
import { useState, useEffect } from 'react'
import {
  Building2, PlusCircle, Pencil, Trash2,
  ClipboardList, CheckSquare, FileX, Tag,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import StatCard from '@/components/StatCard'
import PageHeader from '@/components/PageHeader'
import { inputStyle, labelStyle, btnPrimary, btnSecondary } from '@/lib/styles'

/* ââââ Types ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
interface AgeGroupOption {
  id: number; key: string; label: string; labelEn: string; order: number
}
interface BranchAgeGroup {
  id: number; ageGroupKey: string; label: string; labelEn: string; priceOverride: number | null
}
interface Branch {
  id: number
  name: string
  createdAt: string
  ageGroups: BranchAgeGroup[]
  _count: { subscriptions: number; checkIns: number }
}

/* ââââ Helpers ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
const chip: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
  padding: '0.15rem 0.5rem', borderRadius: '6px',
  backgroundColor: 'var(--accent-subtle)',
  fontSize: '0.7rem', fontWeight: 600, color: 'var(--accent)',
  whiteSpace: 'nowrap',
}

export default function BranchesPage() {
  const [branches,   setBranches]   = useState<Branch[]>([])
  const [ageGroups,  setAgeGroups]  = useState<AgeGroupOption[]>([])
  const [loading,    setLoading]    = useState(false)
  const [showForm,   setShowForm]   = useState(false)
  const [editId,     setEditId]     = useState<number | null>(null)
  const [delId,      setDelId]      = useState<number | null>(null)

  // Form state
  const [formName,     setFormName]     = useState('')
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])

  useEffect(() => {
    load()
    fetch('/api/age-groups').then(r => r.json()).then(setAgeGroups)
  }, [])

  function load() {
    fetch('/api/branches').then(r => r.json()).then(setBranches)
  }

  function startAdd() {
    setEditId(null)
    setFormName('')
    setSelectedKeys([])
    setShowForm(true)
    setTimeout(() => document.getElementById('branch-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  function startEdit(b: Branch) {
    setEditId(b.id)
    setFormName(b.name)
    setSelectedKeys(b.ageGroups.map(ag => ag.ageGroupKey))
    setShowForm(true)
    setTimeout(() => document.getElementById('branch-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  function toggleKey(key: string) {
    setSelectedKeys(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    )
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    if (editId) {
      await fetch(`/api/branches?id=${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formName }),
      })
    } else {
      const res = await fetch('/api/branches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formName }),
      })
      const created = await res.json()
      // Use new branch id for saving age groups
      if (created?.id) {
        await fetch(`/api/branch-age-groups?branchId=${created.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ageGroups: selectedKeys.map(k => ({ ageGroupKey: k })) }),
        })
        setLoading(false); setShowForm(false); setEditId(null); setFormName(''); setSelectedKeys([])
        load()
        return
      }
    }

    // For edit: save age groups
    const targetId = editId!
    await fetch(`/api/branch-age-groups?branchId=${targetId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ageGroups: selectedKeys.map(k => ({ ageGroupKey: k })) }),
    })

    setLoading(false); setShowForm(false); setEditId(null); setFormName(''); setSelectedKeys([])
    load()
  }

  async function confirmDelete(id: number) {
    setLoading(true)
    await fetch(`/api/branches?id=${id}`, { method: 'DELETE' })
    setLoading(false); setDelId(null); load()
  }

  const totalSubs   = branches.reduce((s, b) => s + b._count.subscriptions, 0)
  const totalChecks = branches.reduce((s, b) => s + b._count.checkIns, 0)

  return (
    <div className="animate-fade-in" dir="rtl"
      style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* Header */}
      <PageHeader
        title="Ø§ÙÙØ±ÙØ¹"
        subtitle="Ø¥Ø¯Ø§Ø±Ø© ÙØ±ÙØ¹ Ø§ÙØ£ÙØ§Ø¯ÙÙâ¦ÙØ©"
        actions={
          <button onClick={startAdd}
            style={{ ...btnPrimary, minHeight: '44px', padding: '0.5rem 1rem' }}>
            <PlusCircle size={15} strokeWidth={2.5} />
            <span style={{ whiteSpace: 'nowrap' }}>ÙØ±Ø¹ Ø¬Ø¯ÙØ¯</span>
          </button>
        }
      />

      {/* KPIs */}
      <div className="grid-3col">
        <StatCard title="Ø¹Ø¯Ø¯ Ø§ÙÙØ±ÙØ¹"        value={branches.length} icon={Building2}    color="blue"  />
        <StatCard title="Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª" value={totalSubs}       icon={ClipboardList} color="muted" />
        <StatCard title="Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ­Ø¶ÙØ±"      value={totalChecks}     icon={CheckSquare}  color="muted" />
      </div>

      {/* ââââ Add / Edit Form ââââ */}
      {showForm && (
        <div id="branch-form">
          <Card>
            <CardHeader>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Building2 size={15} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <CardTitle>{editId ? 'ØªØ¹Ø¯ÙÙ Ø§ÙÙØ±Ø¹' : 'Ø¥Ø¶Ø§ÙØ© ÙØ±Ø¹ Ø¬Ø¯ÙØ¯'}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                {/* Branch name */}
                <div>
                  <label style={labelStyle}>Ø§Ø³Ùâ¦ Ø§ÙÙØ±Ø¹ *</label>
                  <input
                    required
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    style={{ ...inputStyle, minHeight: '44px' }}
                    placeholder="Ùâ¦Ø«Ø§Ù: ÙØ±Ø¹ Ø§ÙÙâ¦ÙØ·Ùâ¦Ø Ø§ÙÙØ±Ø¹ Ø§ÙØ±Ø¦ÙØ³Ù..."
                  />
                </div>

                {/* Age groups multi-select */}
                <div>
                  <label style={{ ...labelStyle, marginBottom: '0.5rem', display: 'block' }}>
                    Ø§ÙÙØ¦Ø§Øª Ø§ÙØ¹Ùâ¦Ø±ÙØ© Ø§ÙÙâ¦ØªØ§Ø­Ø© ÙÙ ÙØ°Ø§ Ø§ÙÙØ±Ø¹
                  </label>
                  {ageGroups.length === 0 ? (
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      ÙØ§ ØªÙØ¬Ø¯ ÙØ¦Ø§Øª Ø¹Ùâ¦Ø±ÙØ© ââ Ø£Ø¶ÙÙØ§ Ø£ÙÙØ§Ù Ùâ¦Ù Ø§ÙØ¥Ø¹Ø¯Ø§Ø¯Ø§Øª â Ø§ÙØ£Ø³Ø¹Ø§Ø±
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {ageGroups.map(ag => {
                        const on = selectedKeys.includes(ag.key)
                        return (
                          <button
                            key={ag.key}
                            type="button"
                            onClick={() => toggleKey(ag.key)}
                            style={{
                              padding: '0.5rem 1rem', borderRadius: '10px',
                              border: '1.5px solid',
                              borderColor:     on ? 'var(--accent-border)' : 'var(--border-default)',
                              backgroundColor: on ? 'var(--accent-subtle)' : 'var(--bg-surface)',
                              color:           on ? 'var(--accent)'        : 'var(--text-secondary)',
                              fontWeight: 600, fontSize: '0.875rem',
                              cursor: 'pointer',
                              transition: 'all 0.12s',
                              minHeight: '40px',
                            }}
                          >
                            {ag.label}
                            {ag.labelEn ? (
                              <span style={{ fontSize: '0.72rem', marginRight: '0.3rem', opacity: 0.65 }}>
                                {ag.labelEn}
                              </span>
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  )}
                  {selectedKeys.length > 0 && (
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                      {selectedKeys.length} ÙØ¦Ø© Ùâ¦Ø®ØªØ§Ø±Ø©
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button
                    type="submit" disabled={loading}
                    style={{ ...btnPrimary, minHeight: '44px', flex: '1 1 140px', opacity: loading ? 0.6 : 1 }}>
                    {loading ? 'Ø¬Ø§Ø±Ù Ø§ÙØ­ÙØ¸...' : editId ? 'Ø­ÙØ¸ Ø§ÙØªØ¹Ø¯ÙÙØ§Øª' : 'Ø¥Ø¶Ø§ÙØ© Ø§ÙÙØ±Ø¹'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setEditId(null) }}
                    style={{ ...btnSecondary, minHeight: '44px', flex: '0 0 auto' }}>
                    Ø¥ÙØºØ§Ø¡
                  </button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ââââ Delete confirmation modal ââââ */}
      {delId !== null && (
        <>
          <div onClick={() => setDelId(null)} style={{
            position: 'fixed', inset: 0,
            backgroundColor: 'var(--bg-overlay)', zIndex: 60,
            animation: 'fadeIn 0.18s ease both',
          }} />
          <div style={{
            position: 'fixed', top: '50%', left: '50%',
            transform: 'translate(-50%,-50%)', zIndex: 61,
            backgroundColor: 'var(--bg-card)',
            border: '1.5px solid var(--border-strong)',
            borderRadius: '18px', padding: '1.5rem',
            width: 'min(90vw, 360px)',
            display: 'flex', flexDirection: 'column', gap: '1rem',
            boxShadow: 'var(--shadow-dropdown)',
          }} dir="rtl">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                width: '40px', height: '40px', borderRadius: '12px', flexShrink: 0,
                backgroundColor: 'var(--status-danger-bg)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Trash2 size={18} strokeWidth={2} style={{ color: 'var(--status-danger-text)' }} />
              </div>
              <div>
                <p style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--text-primary)' }}>Ø­Ø°Ù Ø§ÙÙØ±Ø¹</p>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  ÙØ°Ø§ Ø§ÙØ¥Ø¬Ø±Ø§Ø¡ ÙØ§ ÙÙâ¦ÙÙ Ø§ÙØªØ±Ø§Ø¬Ø¹ Ø¹ÙÙ
                </p>
              </div>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Ø­Ø°Ù Ø§ÙÙØ±Ø¹ Ø³ÙØ¤Ø«Ø± Ø¹ÙÙ ÙÙ Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª ÙØ§ÙØ­Ø¶ÙØ± Ø§ÙÙâ¦Ø±ØªØ¨Ø·Ø© Ø¨Ù. ÙÙ Ø£ÙØª Ùâ¦ØªØ£ÙØ¯Ø
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => confirmDelete(delId!)}
                disabled={loading}
                style={{
                  flex: 1, minHeight: '44px', borderRadius: '10px',
                  backgroundColor: 'var(--status-danger-bg)',
                  border: '1.5px solid var(--status-danger-text)',
                  color: 'var(--status-danger-text)',
                  fontWeight: 800, fontSize: '0.875rem', cursor: 'pointer',
                  opacity: loading ? 0.6 : 1,
                }}>
                {loading ? 'Ø¬Ø§Ø±Ù Ø§ÙØ­Ø°Ù...' : 'ÙØ¹Ùâ¦Ø Ø§Ø­Ø°Ù'}
              </button>
              <button onClick={() => setDelId(null)} style={{ ...btnSecondary, flex: 1, minHeight: '44px' }}>
                Ø¥ÙØºØ§Ø¡
              </button>
            </div>
          </div>
        </>
      )}

      {/* ââââ Branches list ââââ */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Building2 size={17} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              <CardTitle>ÙØ§Ø¦Ùâ¦Ø© Ø§ÙÙØ±ÙØ¹</CardTitle>
            </div>
            {branches.length > 0 && (
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                {branches.length} ÙØ±Ø¹
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {branches.length === 0 ? (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              padding: '2.5rem 1rem', gap: '0.625rem', textAlign: 'center',
            }}>
              <div style={{
                width: '52px', height: '52px', borderRadius: '16px',
                backgroundColor: 'var(--bg-surface)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <FileX size={24} strokeWidth={1.5} color="var(--text-disabled)" />
              </div>
              <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                ÙØ§ ØªÙØ¬Ø¯ ÙØ±ÙØ¹ Ø¨Ø¹Ø¯
              </p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Ø£Ø¶Ù ÙØ±Ø¹Ø§Ù Ø¬Ø¯ÙØ¯Ø§Ù Ø¨Ø§ÙØ¶ØºØ· Ø¹ÙÙ Â«ÙØ±Ø¹ Ø¬Ø¯ÙØ¯Â»
              </p>
              <button onClick={startAdd}
                style={{ ...btnPrimary, marginTop: '0.5rem', minHeight: '44px' }}>
                <PlusCircle size={14} strokeWidth={2.5} />
                ÙØ±Ø¹ Ø¬Ø¯ÙØ¯
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {branches.map((b, idx) => (
                <div key={b.id} style={{
                  display: 'flex', alignItems: 'center', gap: '0.875rem',
                  padding: '0.875rem 1rem', borderRadius: '14px',
                  backgroundColor: idx === 0 ? 'var(--accent)' : 'var(--bg-surface)',
                  border: idx === 0 ? 'none' : '1px solid var(--border-default)',
                }}>
                  {/* Rank */}
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
                    backgroundColor: idx === 0 ? 'rgba(255,255,255,0.15)' : 'var(--bg-surface-2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.8rem', fontWeight: 900,
                    color: idx === 0 ? '#fff' : 'var(--text-muted)',
                  }}>
                    {idx + 1}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      fontWeight: 800, fontSize: '0.95rem',
                      color: idx === 0 ? '#fff' : 'var(--text-primary)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {b.name}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '5px', flexWrap: 'wrap' }}>
                      {/* Age group chips */}
                      {b.ageGroups.length > 0 && b.ageGroups.map(ag => (
                        <span key={ag.ageGroupKey} style={{
                          ...chip,
                          backgroundColor: idx === 0 ? 'rgba(255,255,255,0.18)' : 'var(--accent-subtle)',
                          color:           idx === 0 ? '#fff'                   : 'var(--accent)',
                        }}>
                          <Tag size={9} strokeWidth={2.5} />
                          {ag.label}
                        </span>
                      ))}
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                        fontSize: '0.72rem', color: idx === 0 ? 'rgba(255,255,255,0.65)' : 'var(--text-muted)',
                      }}>
                        <ClipboardList size={11} strokeWidth={2} />
                        {b._count.subscriptions} Ø§Ø´ØªØ±Ø§Ù
                      </span>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                        fontSize: '0.72rem', color: idx === 0 ? 'rgba(255,255,255,0.65)' : 'var(--text-muted)',
                      }}>
                        <CheckSquare size={11} strokeWidth={2} />
                        {b._count.checkIns} Ø­Ø¶ÙØ±
                      </span>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexShrink: 0 }}>
                    <button
                      onClick={() => startEdit(b)} title="ØªØ¹Ø¯ÙÙ"
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        padding: '6px', borderRadius: '8px', display: 'flex',
                        minHeight: '36px', minWidth: '36px',
                        alignItems: 'center', justifyContent: 'center',
                        color: idx === 0 ? 'rgba(255,255,255,0.75)' : 'var(--text-muted)',
                        transition: 'color 0.12s, background-color 0.12s',
                      }}
                      onMouseEnter={e => {
                        ;(e.currentTarget as HTMLElement).style.backgroundColor =
                          idx === 0 ? 'rgba(255,255,255,0.15)' : 'var(--bg-surface-hover)'
                        ;(e.currentTarget as HTMLElement).style.color =
                          idx === 0 ? '#fff' : 'var(--text-primary)'
                      }}
                      onMouseLeave={e => {
                        ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
                        ;(e.currentTarget as HTMLElement).style.color =
                          idx === 0 ? 'rgba(255,255,255,0.75)' : 'var(--text-muted)'
                      }}
                    >
                      <Pencil size={15} strokeWidth={2} />
                    </button>
                    <button
                      onClick={() => setDelId(b.id)} title="Ø­Ø°Ù"
                      style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        padding: '6px', borderRadius: '8px', display: 'flex',
                        minHeight: '36px', minWidth: '36px',
                        alignItems: 'center', justifyContent: 'center',
                        color: idx === 0 ? 'rgba(255,255,255,0.55)' : 'var(--destructive)',
                        transition: 'color 0.12s, background-color 0.12s',
                      }}
                      onMouseEnter={e => {
                        ;(e.currentTarget as HTMLElement).style.backgroundColor =
                          idx === 0 ? 'rgba(255,255,255,0.12)' : 'var(--status-danger-bg)'
                        ;(e.currentTarget as HTMLElement).style.color =
                          idx === 0 ? '#fff' : 'var(--status-danger-text)'
                      }}
                      onMouseLeave={e => {
                        ;(e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'
                        ;(e.currentTarget as HTMLElement).style.color =
                          idx === 0 ? 'rgba(255,255,255,0.55)' : 'var(--destructive)'
                      }}
                    >
                      <Trash2 size={15} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
