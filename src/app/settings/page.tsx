'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  Users, Palette, Building2,
  Wallet, Database, Plus, Trash2, Check, X,
  Shield, User, AlertTriangle, Target, DollarSign,
} from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import LangToggle from '@/components/LangToggle'
import ThemeToggle from '@/components/ThemeToggle'
import TargetEditor from '@/components/TargetEditor'
import { useAuth } from '@/lib/AuthContext'
import { useLocale } from '@/lib/LocaleContext'
import { useTheme } from '@/lib/ThemeContext'
import { isSuperAdmin } from '@/lib/permissions'
import { SYSTEM_TABS, getAllTabKeys } from '@/lib/tabRegistry'
import {
  loadSettings, saveSettings, resetSettings,
  DEFAULT_SETTINGS, type SystemSettings,
} from '@/lib/systemSettings'
import type { Dict } from '@/lib/i18n'
import {
  btnPrimary, btnSecondary, btnDestructive,
  inputStyle, labelStyle,
} from '@/lib/styles'

/* â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
interface AdminData {
  id: number; username: string; displayName: string
  role: 'super_admin' | 'admin'; allowedTabs: string[]
  isActive: boolean; createdAt: string
}

type Section = 'admins' | 'lang' | 'academy' | 'pricing' | 'system'

/* â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const card: React.CSSProperties = {
  backgroundColor: 'var(--bg-card)', borderRadius: '12px',
  border: '1px solid var(--border-default)',
  padding: '1.25rem 1.5rem', marginBottom: '1rem',
}
const sectionTitle: React.CSSProperties = {
  fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem',
}
const row: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '1rem',
}
const toggleRow: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  padding: '0.75rem', borderRadius: '8px',
  backgroundColor: 'var(--bg-surface)', cursor: 'pointer',
  gap: '1rem', marginBottom: '0.5rem',
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      style={{
        width: '40px', height: '22px', borderRadius: '99px',
        border: 'none', cursor: 'pointer', flexShrink: 0,
        backgroundColor: on ? 'var(--accent)' : 'var(--border-strong)',
        position: 'relative', transition: 'background-color 0.2s',
      }}
    >
      <span style={{
        position: 'absolute', top: '3px',
        left: on ? '21px' : '3px',
        width: '16px', height: '16px', borderRadius: '99px',
        backgroundColor: 'var(--bg-card)',
        transition: 'left 0.2s cubic-bezier(0.4,0,0.2,1)',
        display: 'block',
      }} />
    </button>
  )
}

function ConfirmModal({
  message, onConfirm, onCancel, t,
}: {
  message: string
  onConfirm: () => void
  onCancel: () => void
  t: (k: keyof Dict) => string
}) {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9000,
      backgroundColor: 'var(--bg-overlay)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem',
    }}>
      <div style={{
        backgroundColor: 'var(--bg-card)', borderRadius: '12px',
        padding: '1.5rem', maxWidth: '420px', width: '100%',
        border: '1px solid var(--border-default)',
      }}>
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <AlertTriangle size={22} style={{ color: 'var(--neon-text)', flexShrink: 0, marginTop: '2px' }} />
          <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>{message}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button onClick={onCancel}  style={{ ...btnSecondary, padding: '0.5rem 1.25rem' }}>{t('cancel')}</button>
          <button onClick={onConfirm} style={{ ...btnPrimary,   padding: '0.5rem 1.25rem' }}>{t('confirm')}</button>
        </div>
      </div>
    </div>
  )
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   SECTION â€” Admins & Tab Access
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function AdminsSection() {
  const { t, dir } = useLocale()
  const [admins,    setAdmins]    = useState<AdminData[]>([])
  const [loading,   setLoading]   = useState(true)
  const [showForm,  setShowForm]  = useState(false)
  const [editId,    setEditId]    = useState<number | null>(null)
  // form state
  const [username,     setUsername]     = useState('')
  const [password,     setPassword]     = useState('')
  const [displayName,  setDisplayName]  = useState('')
  const [role,         setRole]         = useState<'admin' | 'super_admin'>('admin')
  const [selectedTabs, setSelectedTabs] = useState<string[]>([])
  const [isActive,     setIsActive]     = useState(true)
  const [submitting,   setSubmitting]   = useState(false)
  const [error,        setError]        = useState('')
  const [success,      setSuccess]      = useState('')

  const fetchAdmins = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admins')
      if (res.ok) setAdmins(await res.json())
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { fetchAdmins() }, [fetchAdmins])

  function resetForm() {
    setUsername(''); setPassword(''); setDisplayName('')
    setRole('admin'); setSelectedTabs([]); setIsActive(true)
    setError(''); setEditId(null); setShowForm(false)
  }

  function handleEdit(a: AdminData) {
    setEditId(a.id); setUsername(a.username); setPassword('')
    setDisplayName(a.displayName); setRole(a.role)
    setSelectedTabs(a.allowedTabs); setIsActive(a.isActive)
    setShowForm(true); setError('')
  }

  async function handleSubmit() {
    setError(''); setSuccess('')
    if (!displayName.trim()) { setError(t('admins_err_display')); return }
    if (!editId && !username.trim()) { setError(t('admins_err_username')); return }
    if (!editId && !password.trim()) { setError(t('admins_err_password')); return }
    if (role === 'admin' && selectedTabs.length === 0) { setError(t('admins_err_tabs')); return }
    setSubmitting(true)
    try {
      if (editId) {
        const body: Record<string, unknown> = {
          displayName, role,
          allowedTabs: role === 'super_admin' ? getAllTabKeys() : selectedTabs,
          isActive,
        }
        if (password.trim()) body.password = password
        const res = await fetch(`/api/admins/${editId}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!res.ok) { setError((await res.json()).error || t('error_save')); return }
      } else {
        const res = await fetch('/api/admins', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username, password, displayName, role,
            allowedTabs: role === 'super_admin' ? getAllTabKeys() : selectedTabs,
            isActive,
          }),
        })
        if (!res.ok) { setError((await res.json()).error || t('error_save')); return }
      }
      setSuccess(t('success'))
      await fetchAdmins()
      resetForm()
    } catch { setError(t('error_save')) }
    setSubmitting(false)
  }

  async function handleDelete(id: number) {
    if (!confirm(t('admins_delete_confirm'))) return
    await fetch(`/api/admins/${id}`, { method: 'DELETE' })
    fetchAdmins()
  }

  const toggleTab = (k: string) =>
    setSelectedTabs(p => p.includes(k) ? p.filter(x => x !== k) : [...p, k])

  return (
    <div dir={dir}>
      {/* â”€â”€ Header row â”€â”€ */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h3 style={{ ...sectionTitle, marginBottom: 0 }}>
          {t('admins_heading')} ({admins.length})
        </h3>
        {!showForm && (
          <button onClick={() => setShowForm(true)} style={{ ...btnPrimary, padding: '0.5rem 1rem', fontSize: '0.84rem' }}>
            <Plus size={15} strokeWidth={2.5} /> {t('admins_add')}
          </button>
        )}
      </div>

      {/* â”€â”€ Form â”€â”€ */}
      {showForm && (
        <div style={{ ...card, marginBottom: '1rem' }}>
          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem' }}>
            {editId ? t('admins_edit') : t('admins_add')}
          </h4>

          {error   && <Msg type="error"   text={error}   />}
          {success && <Msg type="success" text={success} />}

          <div style={{ display: 'grid', gap: '0.875rem' }}>
            {!editId && (
              <Field label={t('admins_username')}>
                <input type="text" value={username} onChange={e => setUsername(e.target.value)}
                  placeholder="username" style={inputStyle} dir="ltr" />
              </Field>
            )}

            <Field label={editId ? t('admins_password_edit') : t('admins_password')}>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" style={inputStyle} />
            </Field>

            <Field label={t('admins_display_name')}>
              <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)}
                placeholder={dir === 'rtl' ? 'Ù…Ø«Ø§Ù„: Ø£Ø­Ù…Ø¯ Ù…Ø­Ù…Ø¯' : 'e.g. Ahmed Mohamed'}
                style={inputStyle} />
            </Field>

            {/* Role */}
            <Field label={''}>
              <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
                {(['admin', 'super_admin'] as const).map(r => (
                  <label key={r} style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer',
                    padding: '0.6rem 0.875rem', borderRadius: '8px', flex: '1 1 140px',
                    backgroundColor: role === r ? 'var(--accent-subtle)' : 'var(--bg-surface)',
                    border: '1.5px solid', borderColor: role === r ? 'var(--accent-border)' : 'var(--border-default)',
                  }}>
                    <input type="radio" checked={role === r} onChange={() => setRole(r)}
                      style={{ accentColor: 'var(--accent)', flexShrink: 0 }} />
                    {r === 'admin' ? <User size={15} /> : <Shield size={15} />}
                    <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {r === 'admin' ? t('admins_role_admin') : t('admins_role_super')}
                    </span>
                  </label>
                ))}
              </div>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                {t('admins_role_hint')}
              </p>
            </Field>

            {/* Tab permissions */}
            {role === 'admin' && (
              <Field label={`${t('admins_tabs_label')} (${selectedTabs.length}/${SYSTEM_TABS.length})`}>
                <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.625rem' }}>
                  <button type="button" onClick={() => setSelectedTabs(getAllTabKeys())}
                    style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
                    {t('select_all')}
                  </button>
                  <button type="button" onClick={() => setSelectedTabs([])}
                    style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
                    {t('clear_all')}
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '0.5rem' }}>
                  {SYSTEM_TABS.map(tab => {
                    const on = selectedTabs.includes(tab.key)
                    return (
                      <label key={tab.key} style={{
                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                        padding: '0.625rem 0.75rem', borderRadius: '8px', cursor: 'pointer',
                        backgroundColor: on ? 'var(--accent-subtle)' : 'var(--bg-surface)',
                        border: '1.5px solid', borderColor: on ? 'var(--accent-border)' : 'var(--border-default)',
                        transition: 'all 0.12s',
                      }}>
                        <input type="checkbox" checked={on} onChange={() => toggleTab(tab.key)}
                          style={{ width: '16px', height: '16px', accentColor: 'var(--accent)', cursor: 'pointer', flexShrink: 0 }} />
                        <tab.Icon size={15} strokeWidth={2} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                        <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {t(tab.labelKey)}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </Field>
            )}

            {/* Active toggle */}
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '0.625rem', borderRadius: '8px', backgroundColor: 'var(--bg-surface)' }}>
              <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: 'var(--accent)', cursor: 'pointer' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)' }}>{t('admins_active')}</span>
            </label>

            <div style={{ display: 'flex', gap: '0.625rem' }}>
              <button onClick={handleSubmit} disabled={submitting}
                style={{ ...btnPrimary, opacity: submitting ? 0.6 : 1, cursor: submitting ? 'not-allowed' : 'pointer' }}>
                <Check size={16} strokeWidth={2.5} />
                {submitting ? t('saving') : t('save')}
              </button>
              <button onClick={resetForm} disabled={submitting} style={btnSecondary}>
                <X size={16} strokeWidth={2} /> {t('cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* â”€â”€ Admin list â”€â”€ */}
      <div style={card}>
        {loading ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '1rem 0' }}>{t('loading')}</p>
        ) : admins.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '1rem 0' }}>{t('admins_no_admins')}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {admins.map(a => (
              <div key={a.id} style={{
                display: 'flex', alignItems: 'center', gap: '0.875rem',
                padding: '0.875rem', borderRadius: '10px',
                backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)',
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>{a.displayName}</span>
                    {a.role === 'super_admin' && <Badge color="neon">{t('admins_super_badge')}</Badge>}
                    {!a.isActive && <Badge color="danger">{t('admins_inactive_badge')}</Badge>}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>@{a.username}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    {a.role === 'super_admin'
                      ? t('admins_full_access')
                      : `${a.allowedTabs.length} ${t('admins_pages_allowed')}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0 }}>
                  <button onClick={() => handleEdit(a)} style={{ ...btnSecondary, padding: '0.4rem 0.875rem', fontSize: '0.78rem' }}>
                    {t('edit')}
                  </button>
                  <button onClick={() => handleDelete(a.id)} style={btnDestructive} title={t('delete')}>
                    <Trash2 size={15} strokeWidth={2} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   SECTION â€” Language & Appearance
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function LangSection() {
  const { t, locale, dir } = useLocale()
  const { theme } = useTheme()
  return (
    <div dir={dir}>
      <div style={card}>
        <h3 style={sectionTitle}>{t('lang_section_title')}</h3>

        {/* Language picker */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ ...labelStyle, marginBottom: '0.75rem' }}>{t('lang_default')}</label>
          <div style={{ maxWidth: '260px' }}>
            <LangToggle variant="sidebar" />
          </div>
          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {locale === 'ar'
              ? 'Ø§Ù„Ù†Ø¸Ø§Ù… ÙŠØ¹Ù…Ù„ Ø¨Ø§Ù„Ù„ØºØ© Ø§Ù„Ø¹Ø±Ø¨ÙŠØ© (RTL). Ø§Ø¶ØºØ· Ù„Ù„ØªØ¨Ø¯ÙŠÙ„ Ù„Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠØ©.'
              : 'System is in English (LTR). Click to switch to Arabic.'}
          </p>
        </div>

        {/* Theme picker */}
        <div>
          <label style={{ ...labelStyle, marginBottom: '0.75rem' }}>{t('theme_default')}</label>
          <div style={{ maxWidth: '260px' }}>
            <ThemeToggle variant="sidebar" />
          </div>
          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            {theme === 'light' ? t('theme_light_label') : t('theme_dark_label')}
          </p>
        </div>
      </div>
    </div>
  )
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   SECTION â€” Academy & Branches
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function AcademySection() {
  const { t, dir } = useLocale()
  const [settings, setSettings] = useState<SystemSettings>(loadSettings)
  const [saved,    setSaved]    = useState(false)

  function update<K extends keyof SystemSettings>(key: K, val: SystemSettings[K]) {
    setSettings(s => ({ ...s, [key]: val }))
    setSaved(false)
  }

  function handleSave() {
    saveSettings(settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div dir={dir}>
      <div style={card}>
        <h3 style={sectionTitle}>{t('academy_name')}</h3>
        <Field label={t('academy_name')}>
          <input style={inputStyle} value={settings.academyName}
            onChange={e => update('academyName', e.target.value)} />
        </Field>
        <Field label={t('academy_currency')}>
          <input style={{ ...inputStyle, maxWidth: '120px' }} value={settings.currency}
            onChange={e => update('currency', e.target.value)} placeholder="Ø¬.Ù…" dir="ltr" />
        </Field>
      </div>

      <div style={card}>
        <h3 style={sectionTitle}>{t('academy_contact')}</h3>
        <Field label={t('academy_phone')}>
          <input style={inputStyle} value={settings.contactPhone}
            onChange={e => update('contactPhone', e.target.value)} type="tel" dir="ltr" />
        </Field>
        <Field label={t('academy_email')}>
          <input style={inputStyle} value={settings.contactEmail}
            onChange={e => update('contactEmail', e.target.value)} type="email" dir="ltr" />
        </Field>
        <Field label={t('academy_address')}>
          <input style={inputStyle} value={settings.contactAddress}
            onChange={e => update('contactAddress', e.target.value)} />
        </Field>
      </div>

      <SaveBar saved={saved} onSave={handleSave} t={t} />
    </div>
  )
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   SECTION â€” Subscription Pricing
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
interface AgeGroupCfg     { id: number; key: string; label: string; labelEn: string; order: number }
interface TrainingTypeCfg { id: number; key: string; label: string; icon: string;    order: number }
interface PricingRowCfg   { ageGroup: string; trainingType: string; price: number }

function PricingSection() {
  const { t, dir } = useLocale()

  const [ageGroups,     setAgeGroups]     = useState<AgeGroupCfg[]>([])
  const [trainingTypes, setTrainingTypes] = useState<TrainingTypeCfg[]>([])
  const [pricing,       setPricing]       = useState<PricingRowCfg[]>([])
  const [draft,         setDraft]         = useState<Record<string, number>>({})
  const [saving,        setSaving]        = useState(false)
  const [saved,         setSaved]         = useState(false)
  const [loading,       setLoading]       = useState(true)

  // â”€â”€ Age-group editor â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [agShowForm,   setAgShowForm]   = useState(false)
  const [agEditId,     setAgEditId]     = useState<number | null>(null)
  const [agKey,        setAgKey]        = useState('')
  const [agLabel,      setAgLabel]      = useState('')
  const [agLabelEn,    setAgLabelEn]    = useState('')
  const [agError,      setAgError]      = useState('')
  const [agSubmitting, setAgSubmitting] = useState(false)

  // â”€â”€ Training type editor â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [ttShowForm,   setTtShowForm]   = useState(false)
  const [ttEditId,     setTtEditId]     = useState<number | null>(null)
  const [ttLabel,      setTtLabel]      = useState('')
  const [ttIcon,       setTtIcon]       = useState('ðŸ‹ï¸')
  const [ttError,      setTtError]      = useState('')
  const [ttSubmitting, setTtSubmitting] = useState(false)

  const pKey = (ag: string, tt: string) => `${ag}:${tt}`

  const loadAll = () => {
    fetch('/api/pricing-config')
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then((d: { ageGroups: AgeGroupCfg[]; trainingTypes: TrainingTypeCfg[]; pricing: PricingRowCfg[] }) => {
        setAgeGroups(d.ageGroups ?? [])
        setTrainingTypes(d.trainingTypes ?? [])
        setPricing(d.pricing ?? [])
        const init: Record<string, number> = {}
        d.pricing.forEach(r => { init[pKey(r.ageGroup, r.trainingType)] = r.price })
        setDraft(init)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(loadAll, [])

  // â”€â”€ Pricing save â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  function handleChange(ag: string, tt: string, raw: string) {
    const val = raw === '' ? 0 : parseFloat(raw)
    if (!isNaN(val) && val >= 0) { setDraft(d => ({ ...d, [pKey(ag, tt)]: val })); setSaved(false) }
  }

  async function handleSave() {
    setSaving(true)
    const rows: PricingRowCfg[] = ageGroups.flatMap(ag =>
      trainingTypes.map(tt => ({ ageGroup: ag.key, trainingType: tt.key, price: draft[pKey(ag.key, tt.key)] ?? 0 }))
    )
    await fetch('/api/pricing-config', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows }),
    })
    setSaved(true); setTimeout(() => setSaved(false), 2500); setSaving(false)
  }

  // â”€â”€ Age-group handlers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  function resetAgForm() { setAgLabel(''); setAgLabelEn(''); setAgError(''); setAgEditId(null); setAgShowForm(false) }
  function startEditAg(ag: AgeGroupCfg) { setAgEditId(ag.id); setAgKey(ag.key); setAgLabel(ag.label); setAgLabelEn(ag.labelEn || ''); setAgError(''); setAgShowForm(true) }

  async function handleAgSubmit() {
    if (!agLabel.trim()) { setAgError('Ø§Ù„Ø§Ø³Ù… Ø¨Ø§Ù„Ø¹Ø±Ø¨ÙŠ Ù…Ø·Ù„ÙˆØ¨'); return }
    setAgError(''); setAgSubmitting(true)
    try {
      if (agEditId) {
        await fetch('/api/age-groups', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: agEditId, label: agLabel, labelEn: agLabelEn }) })
      } else {
        await fetch('/api/age-groups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label: agLabel, labelEn: agLabelEn }) })
      }
      resetAgForm(); loadAll()
    } catch { setAgError('Ø­Ø¯Ø« Ø®Ø·Ø£') }
    setAgSubmitting(false)
  }

  async function handleAgDelete(ag: AgeGroupCfg) {
    if (!confirm(`Ø­Ø°Ù "${ag.label}"ØŸ`)) return
    await fetch('/api/age-groups', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ag.id }) })
    loadAll()
  }

  // â”€â”€ Training type handlers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  function resetTtForm() { setTtLabel(''); setTtIcon('ðŸ‹ï¸'); setTtError(''); setTtEditId(null); setTtShowForm(false) }
  function startEditTt(tt: TrainingTypeCfg) { setTtEditId(tt.id); setTtLabel(tt.label); setTtIcon(tt.icon); setTtError(''); setTtShowForm(true) }

  async function handleTtSubmit() {
    if (!ttLabel.trim()) { setTtError('Ø§Ù„Ø§Ø³Ù… Ù…Ø·Ù„ÙˆØ¨'); return }
    setTtError(''); setTtSubmitting(true)
    try {
      if (ttEditId) {
        await fetch('/api/training-types', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ttEditId, label: ttLabel, icon: ttIcon }) })
      } else {
        await fetch('/api/training-types', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ label: ttLabel, icon: ttIcon }) })
      }
      resetTtForm(); loadAll()
    } catch { setTtError('Ø­Ø¯Ø« Ø®Ø·Ø£') }
    setTtSubmitting(false)
  }

  async function handleTtDelete(tt: TrainingTypeCfg) {
    if (!confirm(`Ø­Ø°Ù "${tt.label}"ØŸ Ø³ÙŠØªÙ… Ø­Ø°Ù Ø£Ø³Ø¹Ø§Ø±Ù‡ Ø£ÙŠØ¶Ø§Ù‹.`)) return
    await fetch('/api/training-types', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: tt.id }) })
    loadAll()
  }

  const agDisplayLabel = (ag: AgeGroupCfg) => (dir === 'ltr' && ag.labelEn) ? ag.labelEn : ag.label

  if (loading) return <div style={{ padding: '2rem', color: 'var(--text-muted)', textAlign: 'center', fontSize: '0.875rem' }}>{t('loading')}</div>

  return (
    <div dir={dir}>

      {/* â”€â”€ Age Groups â”€â”€ */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ ...sectionTitle, marginBottom: 0 }}>{t('age_groups_title')}</h3>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>{t('age_groups_subtitle')}</p>
          </div>
          {!agShowForm && (
            <button onClick={() => { setAgShowForm(true); setAgEditId(null); setAgLabel(''); setAgLabelEn(''); setAgError('') }}
              style={{ ...btnPrimary, padding: '0.45rem 0.875rem', fontSize: '0.84rem' }}>
              <Plus size={14} strokeWidth={2.5} /> {t('age_groups_add')}
            </button>
          )}
        </div>
        {agShowForm && (
          <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '10px', padding: '0.875rem 1rem', marginBottom: '0.875rem', border: '1px solid var(--border-default)' }}>
            {agError && <Msg type="error" text={agError} />}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.625rem', marginBottom: '0.75rem' }}>
              <Field label="Ø§Ù„Ø§Ø³Ù… Ø¨Ø§Ù„Ø¹Ø±Ø¨ÙŠ *">
                <input value={agLabel} onChange={e => setAgLabel(e.target.value)} placeholder="Ù…Ø«Ø§Ù„: Ù†Ø§Ø´Ø¦ÙŠÙ†" style={inputStyle} dir="rtl" />
              </Field>
              <Field label="Ø§Ù„Ø§Ø³Ù… Ø¨Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠ">
                <input value={agLabelEn} onChange={e => setAgLabelEn(e.target.value)} placeholder="e.g. Juniors" style={inputStyle} dir="ltr" />
              </Field>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={handleAgSubmit} disabled={agSubmitting} style={{ ...btnPrimary, padding: '0.45rem 1rem', fontSize: '0.84rem', opacity: agSubmitting ? 0.6 : 1 }}>
                <Check size={14} strokeWidth={2.5} /> {agSubmitting ? t('saving') : t('save')}
              </button>
              <button onClick={resetAgForm} disabled={agSubmitting} style={{ ...btnSecondary, padding: '0.45rem 1rem', fontSize: '0.84rem' }}>
                <X size={14} strokeWidth={2} /> {t('cancel')}
              </button>
            </div>
          </div>
        )}
        {ageGroups.length === 0
          ? <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', textAlign: 'center', padding: '0.75rem 0' }}>{t('age_groups_no_groups')}</p>
          : <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {ageGroups.map(ag => (
                <div key={ag.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.625rem 0.875rem', borderRadius: '8px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', gap: '0.5rem' }}>
                  <div>
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>{ag.label}</span>
                    {ag.labelEn && <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginInlineStart: '0.5rem' }}>{ag.labelEn}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: '0.375rem' }}>
                    <button onClick={() => startEditAg(ag)} style={{ ...btnSecondary, padding: '0.3rem 0.75rem', fontSize: '0.78rem' }}>{t('edit')}</button>
                    <button onClick={() => handleAgDelete(ag)} style={btnDestructive} title={t('delete')}><Trash2 size={14} strokeWidth={2} /></button>
                  </div>
                </div>
              ))}
            </div>
        }
      </div>

      {/* â”€â”€ Training Types â”€â”€ */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ ...sectionTitle, marginBottom: 0 }}>Ø£Ù†ÙˆØ§Ø¹ Ø§Ù„ØªØ¯Ø±ÙŠØ¨</h3>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>Ø­Ø¯Ø¯ Ø£Ù†ÙˆØ§Ø¹ Ø§Ù„ØªØ¯Ø±ÙŠØ¨ Ø§Ù„Ù…ØªØ§Ø­Ø© (ÙØªÙ†Ø³Ø�’ Ù�’ÙˆØ±Ø©Ø�’ Ø§Ø­ØªØ±Ø§ÙÙŠ...)</p>
          </div>
          {!ttShowForm && (
            <button onClick={() => { setTtShowForm(true); setTtEditId(null); setTtLabel(''); setTtIcon('ðŸ‹ï¸'); setTtError('') }}
              style={{ ...btnPrimary, padding: '0.45rem 0.875rem', fontSize: '0.84rem' }}>
              <Plus size={14} strokeWidth={2.5} /> Ø¥Ø¶Ø§ÙØ© Ù†ÙˆØ¹
            </button>
          )}
        </div>
        {ttShowForm && (
          <div style={{ backgroundColor: 'var(--bg-surface)', borderRadius: '10px', padding: '0.875rem 1rem', marginBottom: '0.875rem', border: '1px solid var(--border-default)' }}>
            {ttError && <Msg type="error" text={ttError} />}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.625rem', marginBottom: '0.75rem' }}>
              <Field label="Ø§Ø³Ù… Ù†ÙˆØ¹ Ø§Ù„ØªØ¯Ø±ÙŠØ¨ *">
                <input value={ttLabel} onChange={e => setTtLabel(e.target.value)} placeholder="Ù…Ø«Ø§Ù„: ÙØªÙ†Ø³Ø�’ Ù�’ÙˆØ±Ø©..." style={inputStyle} dir="rtl" />
              </Field>
              <Field label="Ø§Ù„Ø£ÙŠÙ‚ÙˆÙ†Ø© (Emoji)">
                <input value={ttIcon} onChange={e => setTtIcon(e.target.value)} placeholder="ðŸ‹ï¸"
                  style={{ ...inputStyle, width: '70px', textAlign: 'center', fontSize: '1.3rem' }} />
              </Field>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={handleTtSubmit} disabled={ttSubmitting} style={{ ...btnPrimary, padding: '0.45rem 1rem', fontSize: '0.84rem', opacity: ttSubmitting ? 0.6 : 1 }}>
                <Check size={14} strokeWidth={2.5} /> {ttSubmitting ? t('saving') : t('save')}
              </button>
              <button onClick={resetTtForm} disabled={ttSubmitting} style={{ ...btnSecondary, padding: '0.45rem 1rem', fontSize: '0.84rem' }}>
                <X size={14} strokeWidth={2} /> {t('cancel')}
              </button>
            </div>
          </div>
        )}
        {trainingTypes.length === 0
          ? <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', textAlign: 'center', padding: '0.75rem 0' }}>Ù„Ø§ ØªÙˆØ¬Ø¯ Ø£Ù†ÙˆØ§Ø¹ ØªØ¯Ø±ÙŠØ¨ â€” Ø£Ø¶Ù Ø£ÙˆÙ„Ø§Ù‹</p>
          : <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {trainingTypes.map(tt => (
                <div key={tt.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.875rem', borderRadius: '10px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)' }}>
                  <span style={{ fontSize: '1.2rem' }}>{tt.icon}</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>{tt.label}</span>
                  <div style={{ display: 'flex', gap: '0.25rem', marginInlineStart: '0.25rem' }}>
                    <button onClick={() => startEditTt(tt)} style={{ ...btnSecondary, padding: '0.2rem 0.5rem', fontSize: '0.72rem' }}>{t('edit')}</button>
                    <button onClick={() => handleTtDelete(tt)} style={btnDestructive} title={t('delete')}><Trash2 size={13} strokeWidth={2} /></button>
                  </div>
                </div>
              ))}
            </div>
        }
      </div>

      {/* â”€â”€ Pricing Grid â”€â”€ */}
      <div style={card}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1.25rem' }}>
          <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <DollarSign size={14} strokeWidth={2.2} color="var(--text-on-volt)" />
          </div>
          <div>
            <h3 style={{ ...sectionTitle, marginBottom: 0 }}>{t('pricing_title')}</h3>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>{t('pricing_subtitle')}</p>
          </div>
        </div>

        {ageGroups.length === 0 || trainingTypes.length === 0 ? (
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', textAlign: 'center', padding: '0.75rem 0' }}>
            Ø£Ø¶Ù ÙØ¦Ø§Øª Ø¹Ù…Ø±ÙŠØ© ÙˆØ£Ù†ÙˆØ§Ø¹ ØªØ¯Ø±ÙŠØ¨ Ø£ÙˆÙ„Ø§Ù‹ Ù„ØªØ¸Ù‡Ø± Ù…ØµÙÙˆÙØ© Ø§Ù„Ø£Ø³Ø¹Ø§Ø±
          </p>
        ) : (
          <>
            <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '340px' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '0.5rem 0.75rem', textAlign: dir === 'rtl' ? 'right' : 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', borderBottom: '1.5px solid var(--border-default)' }}>
                      {t('players_training_type')}
                    </th>
                    {ageGroups.map(ag => (
                      <th key={ag.key} style={{ padding: '0.5rem 0.75rem', textAlign: 'center', fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-primary)', borderBottom: '1.5px solid var(--border-default)', whiteSpace: 'nowrap' }}>
                        {agDisplayLabel(ag)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {trainingTypes.map((tt, i) => (
                    <tr key={tt.key} style={{ backgroundColor: i % 2 !== 0 ? 'var(--bg-surface-2)' : 'transparent' }}>
                      <td style={{ padding: '0.625rem 0.75rem', fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                        <span style={{ marginInlineEnd: '0.4rem' }}>{tt.icon}</span>{tt.label}
                      </td>
                      {ageGroups.map(ag => (
                        <td key={ag.key} style={{ padding: '0.5rem 0.625rem', textAlign: 'center' }}>
                          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                            <input
                              type="number" min={0} step={1}
                              value={draft[pKey(ag.key, tt.key)] === 0 ? '' : draft[pKey(ag.key, tt.key)] ?? ''}
                              onChange={e => handleChange(ag.key, tt.key, e.target.value)}
                              placeholder="0" dir="ltr"
                              style={{ ...inputStyle, width: '110px', textAlign: 'center', paddingLeft: '1.75rem', fontSize: '0.9rem', fontVariantNumeric: 'tabular-nums' }}
                            />
                            <span style={{ position: 'absolute', left: '0.5rem', fontSize: '0.72rem', color: 'var(--text-muted)', pointerEvents: 'none', fontWeight: 600 }}>Ø¬</span>
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1.25rem' }}>
              <button onClick={handleSave} disabled={saving} style={{ ...btnPrimary, opacity: saving ? 0.6 : 1 }}>
                <Check size={15} strokeWidth={2.5} /> {saving ? t('saving') : t('pricing_save')}
              </button>
              {saved && <span style={{ fontSize: '0.84rem', color: 'var(--status-success-text)', fontWeight: 600 }}>â�““ {t('pricing_saved')}</span>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   SECTION â€” System & Data
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function SystemSection() {
  const { t, dir } = useLocale()
  const settings = loadSettings()
  const [showResetModal, setShowResetModal] = useState(false)
  const [resetDone,      setResetDone]      = useState(false)

  function handleReset() {
    resetSettings()
    setResetDone(true)
    setShowResetModal(false)
    setTimeout(() => setResetDone(false), 3000)
  }

  return (
    <div dir={dir}>
      {showResetModal && (
        <ConfirmModal
          message={t('system_reset_confirm')}
          onConfirm={handleReset}
          onCancel={() => setShowResetModal(false)}
          t={t}
        />
      )}

      <div style={card}>
        <h3 style={sectionTitle}>{t('system_env')}</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {[
            [t('system_version'),   settings.appVersion],
            [t('system_env_label'), process.env.NODE_ENV ?? 'development'],
            [t('system_db'),        'SQLite (Prisma)'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0.75rem', borderRadius: '6px', backgroundColor: 'var(--bg-surface)' }}>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{k}</span>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-primary)', fontWeight: 700, fontFamily: 'monospace', direction: 'ltr' }}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={card}>
        <h3 style={sectionTitle}>{t('system_reset')}</h3>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.875rem', lineHeight: 1.6 }}>
          {dir === 'rtl'
            ? 'ØªÙØ¹ÙŠØ¯ Ù‡Ø°Ø§ Ø§Ù„Ø¥Ø¬Ø±Ø§Ø¡ Ø¬Ù…ÙŠØ¹ Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ù†Ø¸Ø§Ù… Ø¥Ù„Ù‰ Ø§Ù„Ù‚ÙŠÙ… Ø§Ù„Ø§ÙØªØ±Ø§Ø¶ÙŠØ©. Ù„Ù† ØªÙØ­Ø°Ù Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø£Ø¹Ø¶Ø§Ø¡ Ø£Ùˆ Ø§Ù„Ù…Ø§Ù„ÙŠØ©.'
            : 'Resets all system settings to defaults. Member and financial data will not be deleted.'}
        </p>
        {resetDone && <Msg type="success" text={t('success')} />}
        <button onClick={() => setShowResetModal(true)}
          style={{ ...btnDestructive, border: '1.5px solid var(--border-strong)', borderRadius: '10px', padding: '0.6rem 1.25rem', color: 'var(--destructive-hover)', fontSize: '0.875rem', fontWeight: 700, gap: '0.4rem', display: 'inline-flex', alignItems: 'center' }}>
          <AlertTriangle size={15} strokeWidth={2} />
          {t('system_reset_btn')}
        </button>
      </div>
    </div>
  )
}

/* â”€â”€ Shared micro-components â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={row}>
      {label && <label style={labelStyle}>{label}</label>}
      {children}
    </div>
  )
}

function Badge({ color, children }: { color: 'neon' | 'danger'; children: React.ReactNode }) {
  return (
    <span style={{
      fontSize: '0.6rem', fontWeight: 700, padding: '2px 6px', borderRadius: '4px',
      textTransform: 'uppercase', letterSpacing: '0.03em',
      backgroundColor: color === 'neon' ? 'var(--neon-subtle)' : 'var(--status-danger-bg)',
      color: color === 'neon' ? 'var(--neon-text)' : 'var(--status-danger-text)',
    }}>
      {children}
    </span>
  )
}

function Msg({ type, text }: { type: 'error' | 'success'; text: string }) {
  return (
    <div style={{
      padding: '0.625rem 0.875rem', borderRadius: '8px', marginBottom: '0.75rem',
      fontSize: '0.84rem', lineHeight: 1.5,
      backgroundColor: type === 'error' ? 'var(--status-danger-bg)' : 'var(--status-success-bg)',
      color: type === 'error' ? 'var(--status-danger-text)' : 'var(--status-success-text)',
    }}>
      {text}
    </div>
  )
}

function SaveBar({ saved, onSave, t }: { saved: boolean; onSave: () => void; t: (k: keyof Dict) => string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.25rem' }}>
      <button onClick={onSave} style={btnPrimary}>
        <Check size={16} strokeWidth={2.5} /> {t('save')}
      </button>
      {saved && (
        <span style={{ fontSize: '0.84rem', color: 'var(--status-success-text)', fontWeight: 600 }}>
          â�““ {t('success')}
        </span>
      )}
    </div>
  )
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   SETTINGS PAGE ROOT
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
export default function SettingsPage() {
  const { admin: currentAdmin } = useAuth()
  const { t, dir } = useLocale()
  const [section, setSection] = useState<Section>('admins')

  const sections: { key: Section; labelKey: string; shortKey: string; Icon: React.ElementType }[] = [
    { key: 'admins',  labelKey: 'sec_admins',  shortKey: 'sec_admins_short',  Icon: Users        },
    { key: 'lang',    labelKey: 'sec_lang',    shortKey: 'sec_lang_short',    Icon: Palette      },
    { key: 'academy', labelKey: 'sec_academy', shortKey: 'sec_academy_short', Icon: Building2    },
    { key: 'pricing', labelKey: 'sec_pricing', shortKey: 'sec_pricing_short', Icon: DollarSign   },
    { key: 'system',  labelKey: 'sec_system',  shortKey: 'sec_system_short',  Icon: Database     },
  ]

  if (!currentAdmin || !isSuperAdmin(currentAdmin)) {
    return (
      <div dir={dir} style={{ padding: '2rem', textAlign: 'center' }}>
        <div style={{ ...card, maxWidth: '480px', margin: '0 auto', padding: '3rem 2rem', textAlign: 'center' }}>
          <Shield size={48} strokeWidth={1.5} style={{ color: 'var(--text-disabled)', margin: '0 auto 1rem', display: 'block' }} />
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            {t('access_denied_short')}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{t('access_denied_hint')}</p>
        </div>
      </div>
    )
  }

  return (
    <div dir={dir} className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <PageHeader title={t('settings_title')} subtitle={t('settings_subtitle')} />

      {/* â”€â”€ Section tab strip â”€â”€ */}
      <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <div style={{
          display: 'inline-flex', gap: '4px', padding: '4px',
          backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)',
          borderRadius: '14px', minWidth: 'max-content',
        }}>
          {sections.map(s => {
            const active = section === s.key
            return (
              <button key={s.key} onClick={() => setSection(s.key)} style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.5rem 1rem', borderRadius: '10px', fontSize: '0.84rem',
                fontWeight: 700, border: 'none', cursor: 'pointer', minHeight: '40px',
                backgroundColor: active ? 'var(--accent)' : 'transparent',
                color: active ? 'var(--text-on-volt)' : 'var(--text-secondary)',
                transition: 'background-color 0.15s, color 0.15s', whiteSpace: 'nowrap',
                fontFamily: 'inherit',
              }}>
                <s.Icon size={14} strokeWidth={2.2} />
                <span className="settings-tab-label">{t(s.shortKey as keyof Dict)}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* â”€â”€ Active section â”€â”€ */}
      {section === 'admins'  && <AdminsSection />}
      {section === 'lang'    && <LangSection   />}
      {section === 'academy' && <AcademySection />}
      {section === 'pricing' && <PricingSection />}
      {section === 'system'  && <SystemSection  />}
    </div>
  )
}
