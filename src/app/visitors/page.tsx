'use client'
import {
  useState, useEffect, useRef, useCallback, useId,
} from 'react'
import { createPortal } from 'react-dom'
import {
  Users, PlusCircle, Eye, CheckCircle, UserX,
  ArrowRightLeft, X, ClipboardList,
  Search, AlertCircle, Phone,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import StatCard from '@/components/StatCard'
import PageHeader from '@/components/PageHeader'
import { inputStyle, btnPrimary, btnSecondary } from '@/lib/styles'
import CustomSelect from '@/components/CustomSelect'
import ExportButtons from '@/components/ExportButtons'
import { fmtDate } from '@/lib/export'
import type { CsvSheet, PdfOptions } from '@/lib/export'
import { useLocale } from '@/lib/LocaleContext'

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   TYPES
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
interface Visitor {
  id: number
  name: string
  phone: string | null
  source: string | null
  socialPlatform: string | null
  referredBy: string | null
  referredByPlayerId: number | null
  notes: string | null
  visitDate: string
  converted: boolean
  branchId: number | null
  ageGroupKey: string | null
}

interface Branch        { id: number; name: string; ageGroups: BranchAgeGroup[] }
interface BranchAgeGroup{ ageGroupKey: string; label: string; labelEn: string }
interface TrainingType  { id: number; key: string; label: string }
interface AgeGroup      { id: number; key: string; label: string; labelEn: string }
interface PlayerResult  { id: number; name: string; phone: string | null }

/* Visitor add-form state */
interface AddForm {
  name: string
  phone: string
  source: string
  socialPlatform: string
  referredBy: string
  referredByPlayerId: string
  notes: string
  visitDate: string
  branchId: string
  ageGroupKey: string
}

/* Conversion modal form state */
interface ConvertForm {
  name: string; phone: string
  branchId: string; ageGroupKey: string; trainingType: string
  amount: string; duration: string; notes: string
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   CONSTANTS
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
/** Source options -- keyed so the API stores stable English slugs */
const SOURCE_OPTIONS = [
  { value: 'walk_in',  label: 'Ø²ÙØ§Ø±Ø© Ùâ¦Ø¨Ø§Ø´Ø±Ø©',     labelEn: 'Direct Walk-in'  },
  { value: 'social',   label: 'Ø¥Ø¹ÙØ§ÙØ§Øª / Ø³ÙØ´ÙØ§Ù', labelEn: 'Social Media'    },
  { value: 'referral', label: 'ØªØ±Ø´ÙØ­ Ùâ¦Ù Ø¹Ø¶Ù',      labelEn: 'Member Referral' },
  { value: 'call',     label: 'Ø§ØªØµØ§Ù ÙØ§ØªÙÙ',       labelEn: 'Phone Call'      },
  { value: 'other',    label: 'Ø£Ø®Ø±Ù',              labelEn: 'Other'           },
]

const SOCIAL_PLATFORM_OPTIONS = [
  { value: 'facebook',  label: 'ÙÙØ³Ø¨ÙÙ',    icon: 'ð¦' },
  { value: 'instagram', label: 'Ø¥ÙØ³ØªØ¬Ø±Ø§Ùâ¦',  icon: 'ðâ¸' },
  { value: 'tiktok',    label: 'ØªÙÙ ØªÙÙ',   icon: 'ðµ' },
  { value: 'youtube',   label: 'ÙÙØªÙÙØ¨',    icon: 'âââ¶ï¸' },
]

function socialPlatformLabel(key: string | null): string {
  return SOCIAL_PLATFORM_OPTIONS.find(p => p.value === key)?.label ?? key ?? '--'
}
function socialPlatformIcon(key: string | null): string {
  return SOCIAL_PLATFORM_OPTIONS.find(p => p.value === key)?.icon ?? ''
}

const DURATION_OPTIONS = [
  { value: '30',  label: 'Ø´ÙØ± (30 ÙÙÙâ¦)'    },
  { value: '90',  label: '3 Ø´ÙÙØ± (90 ÙÙÙâ¦)' },
  { value: '180', label: '6 Ø´ÙÙØ± (180 ÙÙÙâ¦)'},
  { value: '365', label: 'Ø³ÙØ© (365 ÙÙÙâ¦)'   },
]

/** Returns today as YYYY-MM-DD local string (safe on SSR too) */
function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

function computeEndDate(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('ar-EG')
}

/** Egyptian mobile: starts with 010/011/012/015, 11 digits total */
const EG_PHONE_RE = /^01[0125]\d{8}$/
function isValidEgPhone(v: string) { return v === '' || EG_PHONE_RE.test(v.replace(/\s/g, '')) }

function sourceLabelAr(key: string | null): string {
  return SOURCE_OPTIONS.find(s => s.value === key)?.label ?? key ?? '--'
}

const EMPTY_ADD_FORM: AddForm = {
  name: '', phone: '', source: '', socialPlatform: '', referredBy: '',
  referredByPlayerId: '', notes: '', visitDate: '',
  branchId: '', ageGroupKey: '',
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   PORTAL -- renders children on document.body, escaping any
   overflow/transform/stacking-context ancestors in the layout tree.
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return createPortal(children, document.body)
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   REFERRAL PLAYER SEARCH  (inline autocomplete)
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
interface ReferralSearchProps {
  value: string
  onChange: (text: string, playerId: string) => void
  onClear: () => void
  confirmed: boolean
}
function ReferralSearch({ value, onChange, onClear, confirmed }: ReferralSearchProps) {
  const [results,   setResults]   = useState<PlayerResult[]>([])
  const [open,      setOpen]      = useState(false)
  const [status,    setStatus]    = useState<'idle'|'loading'|'found'|'empty'>('idle')
  const [activeIdx, setActiveIdx] = useState(-1)
  const [dropStyle, setDropStyle] = useState<React.CSSProperties>({})

  const wrapRef     = useRef<HTMLDivElement>(null)
  const inputRef    = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>|null>(null)
  const listboxId   = useId()

  const position = useCallback(() => {
    if (!wrapRef.current) return
    const r = wrapRef.current.getBoundingClientRect()
    const below = window.innerHeight - r.bottom
    const above = r.top
    const goDown = below >= 180 || below >= above
    setDropStyle({
      position: 'fixed', left: r.left, width: r.width, zIndex: 9999,
      ...(goDown
        ? { top: r.bottom + 4, maxHeight: Math.min(below - 16, 280) }
        : { bottom: window.innerHeight - r.top + 4, maxHeight: Math.min(above - 16, 280) }),
    })
  }, [])

  useEffect(() => {
    if (confirmed || value.length < 2) {
      setResults([]); setStatus('idle'); setOpen(false); return
    }
    setStatus('loading')
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      try {
        const url = new URL('/api/players', window.location.origin)
        url.searchParams.set('q', value.trim())
        const data = await fetch(url.toString()).then(r => r.json()) as PlayerResult[]
        setResults(Array.isArray(data) ? data : [])
        setStatus(Array.isArray(data) && data.length > 0 ? 'found' : 'empty')
        setOpen(true); setActiveIdx(-1); position()
      } catch { setStatus('idle') }
    }, 260)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [value, confirmed, position])

  useEffect(() => {
    if (!open) return
    const up = () => position()
    window.addEventListener('scroll', up, { passive: true, capture: true })
    window.addEventListener('resize', up, { passive: true })
    return () => { window.removeEventListener('scroll', up, { capture: true }); window.removeEventListener('resize', up) }
  }, [open, position])

  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])

  function pick(p: PlayerResult) {
    onChange(p.name + (p.phone ? '  Â·  ' + p.phone : ''), String(p.id))
    setOpen(false); setActiveIdx(-1)
  }

  function handleKey(e: React.KeyboardEvent) {
    if (!open) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx(i => Math.min(i+1, results.length-1)) }
    else if (e.key === 'ArrowUp')   { e.preventDefault(); setActiveIdx(i => Math.max(i-1, 0)) }
    else if (e.key === 'Enter')     { e.preventDefault(); if (activeIdx >= 0 && results[activeIdx]) pick(results[activeIdx]) }
    else if (e.key === 'Escape')    { setOpen(false) }
  }

  const showClear = value.length > 0 && !confirmed

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <div style={{ position: 'relative' }}>
        <Search size={14} strokeWidth={2} style={{
          position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
          color: status === 'loading' ? 'var(--accent)' : confirmed ? 'var(--secondary)' : 'var(--text-muted)',
          pointerEvents: 'none',
        }} />
        <input
          ref={inputRef}
          type="text" value={value}
          onChange={e => { if (confirmed) onClear(); else onChange(e.target.value, '') }}
          onKeyDown={handleKey}
          onFocus={() => { if (results.length > 0 && !confirmed) { position(); setOpen(true) } }}
          placeholder="Ø§Ø¨Ø­Ø« Ø¨Ø§ÙØ§Ø³Ùâ¦ Ø£Ù Ø§ÙÙâ¦ÙØ¨Ø§ÙÙ..."
          autoComplete="off" dir="rtl"
          aria-autocomplete="list"
          aria-controls={open ? listboxId : undefined}
          style={{
            ...inputStyle, minHeight: '44px',
            paddingRight: '2.25rem',
            paddingLeft: showClear ? '2.25rem' : '0.875rem',
            borderColor: confirmed ? 'var(--secondary-border)' : undefined,
          }}
        />
        {showClear && (
          <button type="button" onClick={() => { onClear(); setTimeout(() => inputRef.current?.focus(), 40) }}
            style={{
              position: 'absolute', left: '0.65rem', top: '50%', transform: 'translateY(-50%)',
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', padding: '4px', borderRadius: '6px',
              display: 'flex', alignItems: 'center',
            }}>
            <X size={12} strokeWidth={2.5} />
          </button>
        )}
      </div>

      {open && !confirmed && (
        <ul id={listboxId} role="listbox"
          style={{
            ...dropStyle, margin: 0, padding: '0.375rem',
            backgroundColor: 'var(--bg-card)',
            border: '1.5px solid var(--border-accent)',
            borderRadius: '14px', boxShadow: 'var(--shadow-dropdown)',
            overflowY: 'auto', listStyle: 'none',
          }}
        >
          {status === 'empty' ? (
            <li style={{ padding: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={14} color="var(--text-muted)" />
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>ÙØ§ ÙÙØ¬Ø¯ Ø¹Ø¶Ù Ø¨ÙØ°Ø§ Ø§ÙØ§Ø³Ùâ¦</span>
            </li>
          ) : results.map((p, i) => (
            <li key={p.id} role="option" aria-selected={i === activeIdx}
              onClick={() => pick(p)} onMouseEnter={() => setActiveIdx(i)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.625rem',
                padding: '0.55rem 0.75rem', borderRadius: '10px', cursor: 'pointer',
                backgroundColor: i === activeIdx ? 'var(--accent-hover)' : 'transparent',
                minHeight: '44px',
              }}>
              <div style={{
                width: '28px', height: '28px', borderRadius: '8px', flexShrink: 0,
                backgroundColor: i === activeIdx ? 'var(--accent)' : 'var(--accent-subtle)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.75rem', fontWeight: 900,
                color: i === activeIdx ? 'var(--text-on-lime)' : 'var(--accent)',
              }}>
                {p.name.charAt(0)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {p.name}
                </p>
                {p.phone && (
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', direction: 'ltr', textAlign: 'right', marginTop: '1px' }}>
                    {p.phone}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   PHONE INPUT with Egyptian validation indicator
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
interface PhoneInputProps {
  value: string
  onChange: (v: string) => void
  required?: boolean
}
function PhoneInput({ value, onChange, required = false }: PhoneInputProps) {
  const invalid = value.length > 0 && !isValidEgPhone(value)
  return (
    <div style={{ position: 'relative' }}>
      <Phone size={13} strokeWidth={2} style={{
        position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
        color: invalid ? 'var(--status-danger-text)' : 'var(--text-muted)',
        pointerEvents: 'none',
      }} />
      <input
        required={required}
        type="tel"
        value={value}
        onChange={e => onChange(e.target.value.replace(/[^\d]/g, '').slice(0, 11))}
        placeholder="01xxxxxxxxx"
        inputMode="tel"
        dir="ltr"
        maxLength={11}
        style={{
          ...inputStyle, minHeight: '44px',
          paddingRight: '2.25rem',
          borderColor: invalid ? 'var(--status-danger-text)' : undefined,
        }}
      />
      {invalid && (
        <p style={{ fontSize: '0.7rem', color: 'var(--status-danger-text)', marginTop: '0.25rem' }}>
          Ø±ÙÙâ¦ ØºÙØ± ØµØ­ÙØ­ -- ÙØ¬Ø¨ Ø£Ù ÙØ¨Ø¯Ø£ Ø¨Ù 010/011/012/015 (11 Ø±ÙÙâ¦)
        </p>
      )}
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   MAIN PAGE
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
export default function VisitorsPage() {
  const { t, dir } = useLocale()

  const [month, setMonth] = useState(1)
  const [year,  setYear]  = useState(2025)
  const [ready, setReady] = useState(false)

  const [data, setData] = useState<{
    visitors: Visitor[]; total: number; converted: number; conversionRate: string
  } | null>(null)

  /* ââââ Add-visitor form ââââ */
  const [showForm,  setShowForm]  = useState(false)
  const [form,      setForm]      = useState<AddForm>(EMPTY_ADD_FORM)
  const [loading,   setLoading]   = useState(false)
  const [phoneErr,  setPhoneErr]  = useState(false)

  /* Referral player search text (shown in input) + confirmed flag */
  const [refSearch,    setRefSearch]    = useState('')
  const [refConfirmed, setRefConfirmed] = useState(false)

  /* ââââ Domain data ââââ */
  const [branches,      setBranches]      = useState<Branch[]>([])
  const [ageGroups,     setAgeGroups]     = useState<AgeGroup[]>([])
  const [trainingTypes, setTrainingTypes] = useState<TrainingType[]>([])

  /* ââââ Convert modal ââââ */
  const [convertTarget,  setConvertTarget]  = useState<Visitor | null>(null)
  const [convertLoading, setConvertLoading] = useState(false)
  const [convertError,   setConvertError]   = useState<string | null>(null)
  const [convertSuccess, setConvertSuccess] = useState(false)
  const [cvForm, setCvForm] = useState<ConvertForm>({
    name: '', phone: '', branchId: '', ageGroupKey: '',
    trainingType: '', amount: '', duration: '30', notes: '',
  })

  const addFormBranchAgeGroups =
    branches.find(b => String(b.id) === form.branchId)?.ageGroups ?? []

  const convertBranchAgeGroups =
    branches.find(b => String(b.id) === cvForm.branchId)?.ageGroups ?? []

  /* ââââ Bootstrap ââââ */
  useEffect(() => {
    const d = new Date()
    setMonth(d.getMonth() + 1)
    setYear(d.getFullYear())
    setForm(f => ({ ...f, visitDate: todayISO() }))
    setReady(true)
  }, [])
  useEffect(() => { if (ready) load(month, year) }, [ready, month, year])

  useEffect(() => {
    fetch('/api/branches').then(r => r.ok ? r.json() : []).then(setBranches).catch(() => {})
    fetch('/api/age-groups').then(r => r.ok ? r.json() : [])
      .then((d: AgeGroup[]) => setAgeGroups(Array.isArray(d) ? d : []))
      .catch(() => {})
    fetch('/api/training-types').then(r => r.ok ? r.json() : [])
      .then((d: TrainingType[]) => setTrainingTypes(Array.isArray(d) ? d : []))
      .catch(() => {})
  }, [])

  // Keep a ref that always holds the latest month/year so closures never go stale
  const monthRef = useRef(month)
  const yearRef  = useRef(year)
  useEffect(() => { monthRef.current = month }, [month])
  useEffect(() => { yearRef.current  = year  }, [year])

  function load(m = monthRef.current, y = yearRef.current) {
    fetch(`/api/visitors?month=${m}&year=${y}`).then(r => r.json()).then(setData)
  }

  /* ââââ Add visitor submit ââââ */
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!isValidEgPhone(form.phone)) { setPhoneErr(true); return }
    setPhoneErr(false)
    setLoading(true)
    const res = await fetch('/api/visitors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        socialPlatform:     form.source === 'social' ? (form.socialPlatform || null) : null,
        referredByPlayerId: form.referredByPlayerId || null,
        branchId:           form.branchId   || null,
        ageGroupKey:        form.ageGroupKey || null,
      }),
    })
    setLoading(false)
    if (!res.ok) {
      // Keep the form open so the user doesn't lose their data
      return
    }
    setShowForm(false)
    setForm({ ...EMPTY_ADD_FORM, visitDate: todayISO() })
    setRefSearch(''); setRefConfirmed(false)
    // Pass current month/year explicitly -- bypasses any stale closure
    load(monthRef.current, yearRef.current)
  }

  function resetAddForm() {
    setForm({ ...EMPTY_ADD_FORM, visitDate: todayISO() })
    setRefSearch(''); setRefConfirmed(false); setPhoneErr(false)
  }

  /* ââââ Open convert modal ââââ */
  function openConvert(v: Visitor) {
    setConvertTarget(v)
    setConvertError(null)
    setConvertSuccess(false)
    setCvForm({
      name:         v.name,
      phone:        v.phone ?? '',
      /* Pre-seed branch from visitor intake if available */
      branchId:     v.branchId   ? String(v.branchId)   : '',
      ageGroupKey:  v.ageGroupKey ?? '',
      trainingType: '',
      amount:       '',
      duration:     '30',
      notes:        v.notes ?? '',
    })
  }

  function closeConvert() {
    setConvertTarget(null); setConvertError(null); setConvertSuccess(false)
  }

  async function submitConvert(e: React.FormEvent) {
    e.preventDefault()
    if (!convertTarget) return
    setConvertLoading(true); setConvertError(null)
    try {
      const res = await fetch('/api/visitors/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitorId:    convertTarget.id,
          name:         cvForm.name,
          phone:        cvForm.phone || null,
          branchId:     cvForm.branchId,
          ageGroupKey:  cvForm.ageGroupKey  || null,
          trainingType: cvForm.trainingType || null,
          amount:       cvForm.amount,
          duration:     cvForm.duration,
          notes:        cvForm.notes || null,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.error ?? `HTTP ${res.status}`)
      }
      setConvertSuccess(true)
      load(monthRef.current, yearRef.current)
      setTimeout(closeConvert, 1800)
    } catch (err: unknown) {
      setConvertError(err instanceof Error ? err.message : 'Ø­Ø¯Ø« Ø®Ø·Ø£ ØºÙØ± Ùâ¦ØªÙÙØ¹')
    } finally {
      setConvertLoading(false)
    }
  }

  /* ââââ Add button (header) ââââ */
  const AddBtn = (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
      {data && data.total > 0 && (
        <ExportButtons
          label="Ø§ÙØ²ÙØ§Ø±"
          onCSV={() => ({
            sheets: [{
              name: 'Ø§ÙØ²ÙØ§Ø±',
              headers: ['Ø§ÙØ§Ø³Ùâ¦','Ø§ÙÙâ¦ÙØ¨Ø§ÙÙ','Ø§ÙÙâ¦ØµØ¯Ø±','Ø§ÙÙâ¦ÙØ­ÙÙ','Ø§ÙÙØ±Ø¹','Ø§ÙÙØ¦Ø©','ØªØ§Ø±ÙØ® Ø§ÙØ²ÙØ§Ø±Ø©','Ø§ÙØ­Ø§ÙØ©'],
              rows: (data?.visitors ?? []).map(v => [
                v.name,
                v.phone ?? '',
                sourceLabelAr(v.source),
                v.referredBy ?? '',
                branches.find(b => b.id === v.branchId)?.name ?? '',
                v.ageGroupKey ?? '',
                fmtDate(v.visitDate),
                v.converted ? 'ØªØ­ÙÙâÙ ÙÙâ¦Ø´ØªØ±Ù' : 'Ø²ÙØ§Ø±Ø© ÙÙØ·',
              ]),
            } as CsvSheet],
            filename: 'Ø§ÙØ²ÙØ§Ø±',
          })}
          onPDF={() => {
            const visitors = data?.visitors ?? []
            const rows = visitors.map((v, i) => `
              <tr>
                <td>${i+1}</td><td>${v.name}</td>
                <td dir="ltr" style="text-align:right">${v.phone ?? '--'}</td>
                <td>${sourceLabelAr(v.source)}</td>
                <td>${v.referredBy ?? '--'}</td>
                <td dir="ltr" style="text-align:right">${fmtDate(v.visitDate)}</td>
                <td>${v.converted ? 'Ùâ¦Ø´ØªØ±Ù' : 'Ø²ÙØ§Ø±Ø©'}</td>
              </tr>`).join('')
            const body = `
              <div class="pdf-section">
                <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr)">
                  <div class="kpi-card"><div class="kpi-label">Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ²ÙØ§Ø±Ø§Øª</div><div class="kpi-value">${data?.total ?? 0}</div></div>
                  <div class="kpi-card"><div class="kpi-label">ØªØ­ÙÙÙØ§ ÙØ§Ø´ØªØ±Ø§ÙØ§Øª</div><div class="kpi-value">${data?.converted ?? 0}</div></div>
                  <div class="kpi-card"><div class="kpi-label">ÙØ³Ø¨Ø© Ø§ÙØªØ­ÙÙÙ</div><div class="kpi-value">${data?.conversionRate ?? 0}%</div></div>
                </div>
              </div>
              <div class="pdf-section">
                <div class="pdf-section-title">ÙØ§Ø¦Ùâ¦Ø© Ø§ÙØ²ÙØ§Ø±</div>
                <table>
                  <thead><tr><th>#</th><th>Ø§ÙØ§Ø³Ùâ¦</th><th>Ø§ÙÙâ¦ÙØ¨Ø§ÙÙ</th><th>Ø§ÙÙâ¦ØµØ¯Ø±</th><th>Ø§ÙÙâ¦ÙØ­ÙÙ</th><th>Ø§ÙØªØ§Ø±ÙØ®</th><th>Ø§ÙØ­Ø§ÙØ©</th></tr></thead>
                  <tbody>${rows}</tbody>
                </table>
              </div>`
            return { title: t('visitors_title'), body } as PdfOptions
          }}
        />
      )}
      <button
        onClick={() => { setShowForm(v => !v); if (showForm) resetAddForm() }}
        style={{ ...btnPrimary, padding: '0.5rem 1rem', minHeight: '44px' }}
      >
        <PlusCircle size={15} strokeWidth={2.5} />
        <span style={{ whiteSpace: 'nowrap' }}>{t('visitors_add')}</span>
      </button>
    </div>
  )

  /* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
     RENDER
     ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
  return (
    <div className="animate-fade-in" dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      <PageHeader
        title={t('visitors_title')}
        subtitle={t('visitors_subtitle')}
        month={month} year={year}
        onMonthChange={setMonth} onYearChange={setYear}
        actions={AddBtn}
      />

      {data && (
        <div className="grid-3col">
          <StatCard title={t('visitors_total')}     value={data.total}               icon={Eye}         color="blue"   />
          <StatCard title={t('visitors_converted')} value={data.converted}            icon={CheckCircle} color="green"  />
          <StatCard title={t('visitors_rate')}      value={`${data.conversionRate}%`} icon={Users}       color="yellow" />
        </div>
      )}

      {/* ââ¢ââ¢ ADD VISITOR FORM ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */}
      {showForm && (
        <Card>
          <CardHeader>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <CardTitle>ØªØ³Ø¬ÙÙ Ø²ÙØ§Ø±Ø© Ø¬Ø¯ÙØ¯Ø©</CardTitle>
              <button type="button" onClick={() => { setShowForm(false); resetAddForm() }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px', display: 'flex', borderRadius: '6px' }}>
                <X size={16} strokeWidth={2} />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-grid">

                {/* Name */}
                <Field label="Ø§ÙØ§Ø³Ùâ¦ Ø§ÙÙØ§Ùâ¦Ù *">
                  <input
                    required value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    style={{ ...inputStyle, minHeight: '44px' }}
                    placeholder="Ø§Ø³Ùâ¦ Ø§ÙØ²Ø§Ø¦Ø±"
                  />
                </Field>

                {/* Phone with Egyptian validation */}
                <Field label="Ø±ÙÙâ¦ Ø§ÙÙâ¦ÙØ¨Ø§ÙÙ">
                  <PhoneInput
                    value={form.phone}
                    onChange={v => { setForm(f => ({ ...f, phone: v })); setPhoneErr(false) }}
                  />
                  {phoneErr && (
                    <p style={{ fontSize: '0.7rem', color: 'var(--status-danger-text)', marginTop: '0.2rem' }}>
                      Ø±ÙÙâ¦ Ø§ÙÙâ¦ÙØ¨Ø§ÙÙ ØºÙØ± ØµØ­ÙØ­
                    </p>
                  )}
                </Field>

                {/* Branch -- required */}
                <Field label="Ø§ÙÙØ±Ø¹ *">
                  <CustomSelect
                    required
                    value={form.branchId}
                    onChange={v => setForm(f => ({ ...f, branchId: v, ageGroupKey: '' }))}
                    placeholder="Ø§Ø®ØªØ± Ø§ÙÙØ±Ø¹..."
                    options={branches.map(b => ({ value: String(b.id), label: b.name }))}
                  />
                </Field>

                {/* Age Group */}
                <Field label="Ø§ÙÙØ¦Ø© Ø§ÙØ¹Ùâ¦Ø±ÙØ© Ø§ÙÙâ¦ÙØªÙâ¦ Ø¨ÙØ§">
                  <CustomSelect
                    value={form.ageGroupKey}
                    onChange={v => setForm(f => ({ ...f, ageGroupKey: v }))}
                    placeholder="Ø§Ø®ØªØ± Ø§ÙÙØ¦Ø©..."
                    options={(addFormBranchAgeGroups.length > 0
                      ? addFormBranchAgeGroups
                      : ageGroups.map(ag => ({ ageGroupKey: ag.key, label: ag.label, labelEn: ag.labelEn }))
                    ).map(ag => ({
                      value: ag.ageGroupKey,
                      label: ag.label + (ag.labelEn ? ` (${ag.labelEn})` : ''),
                    }))}
                  />
                </Field>

                {/* Source */}
                <Field label="Ùâ¦ØµØ¯Ø± Ø§ÙØ²ÙØ§Ø±Ø©">
                  <CustomSelect
                    value={form.source}
                    onChange={src => {
                      setForm(f => ({
                        ...f,
                        source: src,
                        socialPlatform: '',
                        referredBy: '',
                        referredByPlayerId: '',
                      }))
                      setRefSearch(''); setRefConfirmed(false)
                    }}
                    placeholder="Ø§Ø®ØªØ± Ø§ÙÙâ¦ØµØ¯Ø±..."
                    options={SOURCE_OPTIONS.map(s => ({ value: s.value, label: s.label }))}
                  />
                </Field>

                {/* Social Platform sub-selector -- only when source === 'social' */}
                {form.source === 'social' ? (
                  <Field label="Ùâ¦ÙØµØ© Ø§ÙØ³ÙØ´ÙØ§Ù Ùâ¦ÙØ¯ÙØ§">
                    <CustomSelect
                      value={form.socialPlatform}
                      onChange={v => setForm(f => ({ ...f, socialPlatform: v }))}
                      placeholder="Ø§Ø®ØªØ± Ø§ÙÙâ¦ÙØµØ©..."
                      options={SOCIAL_PLATFORM_OPTIONS.map(p => ({
                        value: p.value,
                        label: p.label,
                        icon:  p.icon,
                      }))}
                    />
                  </Field>
                ) : (
                  /* Referral search when source = referral */
                  form.source === 'referral' ? (
                    <Field label="Ø¨Ø­Ø« Ø¹Ù Ø§ÙØ¹Ø¶Ù Ø§ÙÙâ¦ÙØ­ÙÙ">
                      <ReferralSearch
                        value={refSearch}
                        confirmed={refConfirmed}
                        onChange={(text, pid) => {
                          setRefSearch(text)
                          if (pid) {
                            setRefConfirmed(true)
                            setForm(f => ({ ...f, referredByPlayerId: pid, referredBy: text.split('  Â·  ')[0] }))
                          }
                        }}
                        onClear={() => {
                          setRefSearch(''); setRefConfirmed(false)
                          setForm(f => ({ ...f, referredByPlayerId: '', referredBy: '' }))
                        }}
                      />
                      {refConfirmed && (
                        <p style={{ fontSize: '0.7rem', color: 'var(--secondary)', marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                          <CheckCircle size={11} strokeWidth={2.5} /> ØªÙâ¦ ØªØ­Ø¯ÙØ¯ Ø§ÙØ¹Ø¶Ù Ø§ÙÙâ¦ÙØ­ÙÙ
                        </p>
                      )}
                    </Field>
                  ) : (
                    /* Free-text referral for other sources */
                    form.source && form.source !== 'walk_in' && form.source !== 'call' ? (
                      <Field label="Ùâ¦ÙØ­ÙÙ Ø¨ÙØ§Ø³Ø·Ø© (Ø§Ø®ØªÙØ§Ø±Ù)">
                        <input
                          value={form.referredBy}
                          onChange={e => setForm(f => ({ ...f, referredBy: e.target.value }))}
                          style={{ ...inputStyle, minHeight: '44px' }}
                          placeholder="Ø§Ø³Ùâ¦ Ø§ÙØ´Ø®Øµ Ø£Ù Ø§ÙØ­Ø³Ø§Ø¨..."
                        />
                      </Field>
                    ) : <div />
                  )
                )}

                {/* Visit Date -- defaults to today */}
                <Field label="ØªØ§Ø±ÙØ® Ø§ÙØ²ÙØ§Ø±Ø©">
                  <input
                    type="date" value={form.visitDate}
                    onChange={e => setForm(f => ({ ...f, visitDate: e.target.value }))}
                    style={{ ...inputStyle, minHeight: '44px' }}
                  />
                </Field>

                {/* Notes */}
                <Field label="Ùâ¦ÙØ§Ø­Ø¸Ø§Øª">
                  <input
                    value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    style={{ ...inputStyle, minHeight: '44px' }}
                    placeholder="Ùâ¦ÙØ§Ø­Ø¸Ø§Øª..."
                  />
                </Field>

              </div>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="submit" disabled={loading}
                  style={{ ...btnPrimary, minHeight: '44px', flex: '1 1 140px', opacity: loading ? 0.6 : 1 }}
                >
                  {loading ? 'Ø¬Ø§Ø±Ù Ø§ÙØ­ÙØ¸...' : 'Ø­ÙØ¸ Ø§ÙØ²Ø§Ø¦Ø±'}
                </button>
                <button
                  type="button" onClick={() => { setShowForm(false); resetAddForm() }}
                  style={{ ...btnSecondary, minHeight: '44px', flex: '0 0 auto' }}
                >
                  Ø¥ÙØºØ§Ø¡
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ââ¢ââ¢ VISITORS LIST ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
              <Users size={17} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0 }} />
              <CardTitle>ÙØ§Ø¦Ùâ¦Ø© Ø§ÙØ²ÙØ§Ø±</CardTitle>
            </div>
            {data && data.total > 0 && (
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                {data.total} Ø²ÙØ§Ø±Ø©
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!data || data.visitors.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1rem', gap: '0.625rem', textAlign: 'center' }}>
              <div style={{ width: '52px', height: '52px', borderRadius: '16px', backgroundColor: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.25rem' }}>
                <UserX size={24} strokeWidth={1.5} color="var(--text-disabled)" />
              </div>
              <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                ÙØ§ ØªÙØ¬Ø¯ Ø²ÙØ§Ø±Ø§Øª ÙÙ ÙØ°Ø§ Ø§ÙØ´ÙØ±
              </p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', maxWidth: '220px', lineHeight: 1.5 }}>
                Ø³Ø¬ÙâÙ Ø²Ø§Ø¦Ø±Ø§Ù Ø¬Ø¯ÙØ¯Ø§Ù Ø¨Ø§ÙØ¶ØºØ· Ø¹ÙÙ Ø²Ø± Â«Ø¥Ø¶Ø§ÙØ© Ø²Ø§Ø¦Ø±Â»
              </p>
            </div>
          ) : (
            <>
              {/* Mobile */}
              <div className="mobile-card-list">
                {data.visitors.map(v => (
                  <VisitorMobileCard key={v.id} visitor={v} onConvert={openConvert} branches={branches} />
                ))}
              </div>

              {/* Desktop */}
              <div className="table-desktop table-scroll">
                <table style={{ width: '100%', minWidth: '620px', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                  <thead>
                    <tr>
                      {['Ø§ÙØ§Ø³Ùâ¦','Ø§ÙÙâ¦ÙØ¨Ø§ÙÙ','Ø§ÙÙâ¦ØµØ¯Ø±','Ø§ÙÙØ±Ø¹','Ø§ÙØªØ§Ø±ÙØ®','Ø§ÙØ­Ø§ÙØ©',''].map((h, i) => (
                        <th key={i} style={{
                          padding: '0 0.5rem 0.75rem 0',
                          fontWeight: 700, fontSize: '0.7rem',
                          letterSpacing: '0.05em', textTransform: 'uppercase' as const,
                          color: 'var(--text-muted)', textAlign: 'right' as const,
                          borderBottom: '1.5px solid var(--border-default)',
                          whiteSpace: 'nowrap' as const,
                        }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.visitors.map((v, idx) => (
                      <tr key={v.id} style={{
                        borderBottom: '1px solid var(--border-default)',
                        backgroundColor: idx % 2 !== 0 ? 'var(--bg-surface-2)' : 'transparent',
                      }}>
                        <td style={{ padding: '0.75rem 0.5rem 0.75rem 0', fontWeight: 700, color: 'var(--text-primary)', maxWidth: '130px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {v.name}
                        </td>
                        <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', direction: 'ltr', textAlign: 'right' }}>
                          {v.phone || '--'}
                        </td>
                        <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {sourceLabelAr(v.source)}
                          {v.source === 'social' && v.socialPlatform && (
                            <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--secondary)', marginTop: '1px' }}>
                              {socialPlatformIcon(v.socialPlatform)} {socialPlatformLabel(v.socialPlatform)}
                            </span>
                          )}
                          {v.referredBy && (
                            <span style={{ display: 'block', fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                              â³ {v.referredBy}
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                          {branches.find(b => b.id === v.branchId)?.name ?? '--'}
                        </td>
                        <td style={{ padding: '0.75rem 0.5rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', direction: 'ltr', textAlign: 'right' }}>
                          {new Date(v.visitDate).toLocaleDateString('ar-EG')}
                        </td>
                        <td style={{ padding: '0.75rem 0.5rem' }}>
                          <Badge variant={v.converted ? 'neon' : 'warning'}>
                            {v.converted ? 'Ùâ¦Ø´ØªØ±Ù' : 'Ø²ÙØ§Ø±Ø© ÙÙØ·'}
                          </Badge>
                        </td>
                        <td style={{ padding: '0.75rem 0', textAlign: 'left', whiteSpace: 'nowrap' }}>
                          {!v.converted && <ConvertButton onClick={() => openConvert(v)} />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ââ¢ââ¢ CONVERT MODAL ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */}
      {convertTarget && (
        <Portal>
          <ConvertModal
            visitor={convertTarget}
            form={cvForm} setForm={setCvForm}
            branches={branches}
            trainingTypes={trainingTypes}
            selectedBranchAgeGroups={convertBranchAgeGroups}
            loading={convertLoading}
            error={convertError}
            success={convertSuccess}
            onSubmit={submitConvert}
            onClose={closeConvert}
          />
        </Portal>
      )}
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   CONVERT BUTTON
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
function ConvertButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button" onClick={onClick} title="ØªØ­ÙÙÙ Ø¥ÙÙ Ùâ¦Ø´ØªØ±Ù"
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
        backgroundColor: 'var(--accent)', color: 'var(--text-on-lime)',
        fontSize: '0.72rem', fontWeight: 700,
        padding: '0.3rem 0.65rem', borderRadius: '8px', border: 'none',
        cursor: 'pointer', whiteSpace: 'nowrap', minHeight: '32px',
        transition: 'opacity 0.15s',
      }}
      onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.opacity = '0.82')}
      onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.opacity = '1')}
    >
      <ArrowRightLeft size={11} strokeWidth={2.5} />
      ØªØ­ÙÙÙ
    </button>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   CONVERT MODAL
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
interface ConvertModalProps {
  visitor: Visitor
  form: ConvertForm
  setForm: React.Dispatch<React.SetStateAction<ConvertForm>>
  branches: Branch[]
  trainingTypes: TrainingType[]
  selectedBranchAgeGroups: BranchAgeGroup[]
  loading: boolean; error: string | null; success: boolean
  onSubmit: (e: React.FormEvent) => void
  onClose: () => void
}

function ConvertModal({
  visitor, form, setForm,
  branches, trainingTypes, selectedBranchAgeGroups,
  loading, error, success, onSubmit, onClose,
}: ConvertModalProps) {

  const endPreview = computeEndDate(parseInt(form.duration || '30'))

  function handleBackdrop(e: React.MouseEvent<HTMLDivElement>) {
    if ((e.target as HTMLDivElement).dataset.backdrop === 'true') onClose()
  }

  return (
    <div data-backdrop="true" onClick={handleBackdrop} style={{
      position: 'fixed', inset: 0, zIndex: 9000,
      backgroundColor: 'var(--bg-overlay)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem',
      overflowY: 'auto',
      animation: 'fadeIn 0.18s ease',
    }}>
      <div
        onClick={e => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1.5px solid var(--border-default)',
          borderRadius: '18px',
          width: '100%', maxWidth: '560px',
          maxHeight: 'calc(100dvh - 2rem)',
          overflowY: 'auto',
          boxShadow: 'var(--shadow-dropdown)',
          display: 'flex', flexDirection: 'column',
          margin: 'auto',
        }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '1.125rem 1.375rem 1rem',
          borderBottom: '1px solid var(--border-default)', flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <div style={{
              width: '34px', height: '34px', borderRadius: '10px', flexShrink: 0,
              backgroundColor: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <ArrowRightLeft size={16} strokeWidth={2.5} style={{ color: 'var(--text-on-lime)' }} />
            </div>
            <div>
              <h2 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                ØªØ­ÙÙÙ Ø¥ÙÙ Ùâ¦Ø´ØªØ±Ù
              </h2>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', margin: 0 }}>{visitor.name}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-muted)', padding: '6px', borderRadius: '8px',
            display: 'flex', alignItems: 'center', minWidth: '32px', minHeight: '32px',
          }}>
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Success */}
        {success ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2.5rem 1.5rem', gap: '0.75rem', textAlign: 'center' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '18px', backgroundColor: 'var(--status-success-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircle size={28} strokeWidth={2} style={{ color: 'var(--accent)' }} />
            </div>
            <p style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>ØªÙâ¦ Ø§ÙØªØ­ÙÙÙ Ø¨ÙØ¬Ø§Ø­!</p>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              ØªÙâ¦ ØªØ³Ø¬ÙÙ <strong>{visitor.name}</strong> ÙÙâ¦Ø´ØªØ±Ù ÙØ¥ÙØ´Ø§Ø¡ Ø§Ø´ØªØ±Ø§Ù ÙØ´Ø·.
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} style={{ padding: '1.25rem 1.375rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {/* Pre-fill banner */}
            <div style={{
              backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
              borderRadius: '10px', padding: '0.65rem 0.875rem',
              fontSize: '0.78rem', lineHeight: 1.6, color: 'var(--text-secondary)',
            }}>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Ø¨ÙØ§ÙØ§Øª Ùâ¦Ø³Ø¨ÙØ© Ø§ÙØªØ¹Ø¨Ø¦Ø© </span>
              Ùâ¦Ù Ùâ¦ÙÙ Ø§ÙØ²Ø§Ø¦Ø± -- ØªØ­ÙÙ ÙØ£ÙÙâ¦Ù Ø§ÙØ­ÙÙÙ Ø§ÙÙâ¦Ø·ÙÙØ¨Ø©.
            </div>

            <div className="form-grid">
              <Field label="Ø§ÙØ§Ø³Ùâ¦ Ø§ÙÙØ§Ùâ¦Ù *">
                <input required value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  style={{ ...inputStyle, minHeight: '44px' }} placeholder="Ø§ÙØ§Ø³Ùâ¦ Ø§ÙÙØ§Ùâ¦Ù" />
              </Field>

              <Field label="Ø±ÙÙâ¦ Ø§ÙÙâ¦ÙØ¨Ø§ÙÙ">
                <PhoneInput value={form.phone} onChange={v => setForm(f => ({ ...f, phone: v }))} />
              </Field>

              <Field label="Ø§ÙÙØ±Ø¹ *">
                <CustomSelect
                  required
                  value={form.branchId}
                  onChange={v => setForm(f => ({ ...f, branchId: v, ageGroupKey: '' }))}
                  placeholder="Ø§Ø®ØªØ± Ø§ÙÙØ±Ø¹..."
                  options={branches.map(b => ({ value: String(b.id), label: b.name }))}
                />
              </Field>

              <Field label="Ø§ÙÙØ¦Ø© Ø§ÙØ¹Ùâ¦Ø±ÙØ©">
                <CustomSelect
                  value={form.ageGroupKey}
                  onChange={v => setForm(f => ({ ...f, ageGroupKey: v }))}
                  placeholder={
                    !form.branchId ? 'Ø§Ø®ØªØ± Ø§ÙÙØ±Ø¹ Ø£ÙÙØ§Ù...'
                    : selectedBranchAgeGroups.length === 0 ? 'ÙØ§ ØªÙØ¬Ø¯ ÙØ¦Ø§Øª'
                    : 'Ø§Ø®ØªØ± Ø§ÙÙØ¦Ø©...'
                  }
                  disabled={!form.branchId || selectedBranchAgeGroups.length === 0}
                  options={selectedBranchAgeGroups.map(ag => ({
                    value: ag.ageGroupKey,
                    label: ag.label + (ag.labelEn ? ` (${ag.labelEn})` : ''),
                  }))}
                />
              </Field>

              <Field label="ÙÙØ¹ Ø§ÙØªØ¯Ø±ÙØ¨">
                <CustomSelect
                  value={form.trainingType}
                  onChange={v => setForm(f => ({ ...f, trainingType: v }))}
                  placeholder="Ø§Ø®ØªØ± ÙÙØ¹ Ø§ÙØªØ¯Ø±ÙØ¨..."
                  options={trainingTypes.map(tt => ({ value: tt.key, label: tt.label }))}
                />
              </Field>

              <Field label="Ø§ÙÙâ¦Ø¨ÙØº (Ø¬) *">
                <input required type="number" min="0" value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  style={{ ...inputStyle, minHeight: '44px' }} placeholder="0" inputMode="numeric" />
              </Field>

              <div style={{ gridColumn: '1 / -1' }}>
                <Field label="Ùâ¦Ø¯Ø© Ø§ÙØ§Ø´ØªØ±Ø§Ù">
                  <CustomSelect
                    value={form.duration}
                    onChange={v => setForm(f => ({ ...f, duration: v }))}
                    placeholder="Ø§Ø®ØªØ± Ø§ÙÙâ¦Ø¯Ø©..."
                    options={DURATION_OPTIONS}
                  />
                </Field>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <ClipboardList size={12} strokeWidth={2} />
                  <span>ØªØ§Ø±ÙØ® Ø§ÙØ§ÙØªÙØ§Ø¡ Ø§ÙÙâ¦ØªÙÙØ¹: <strong style={{ color: 'var(--text-secondary)' }}>{endPreview}</strong></span>
                </div>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <Field label="Ùâ¦ÙØ§Ø­Ø¸Ø§Øª">
                  <input value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    style={{ ...inputStyle, minHeight: '44px' }} placeholder="Ùâ¦ÙØ§Ø­Ø¸Ø§Øª Ø¥Ø¶Ø§ÙÙØ©..." />
                </Field>
              </div>
            </div>

            {error && (
              <div style={{
                backgroundColor: 'var(--status-danger-bg)',
                border: '1px solid rgba(220,60,60,0.25)',
                borderRadius: '10px', padding: '0.65rem 0.875rem',
                fontSize: '0.8rem', color: 'var(--status-danger-text)', lineHeight: 1.5,
              }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '0.25rem' }}>
              <button type="submit"
                disabled={loading || !form.branchId || !form.amount}
                style={{ ...btnPrimary, flex: '1 1 auto', minHeight: '48px', fontSize: '0.9rem',
                  opacity: (loading || !form.branchId || !form.amount) ? 0.5 : 1 }}>
                {loading
                  ? 'Ø¬Ø§Ø±Ù Ø§ÙØªØ­ÙÙÙ...'
                  : <><ArrowRightLeft size={15} strokeWidth={2.5} /> ØªØ­ÙÙÙ Ø¥ÙÙ Ùâ¦Ø´ØªØ±Ù</>}
              </button>
              <button type="button" onClick={onClose}
                style={{ ...btnSecondary, minHeight: '48px', flex: '0 0 auto' }}>
                Ø¥ÙØºØ§Ø¡
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   MOBILE VISITOR CARD
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
function VisitorMobileCard({
  visitor: v, onConvert, branches,
}: {
  visitor: Visitor
  onConvert: (v: Visitor) => void
  branches: Branch[]
}) {
  const branchName = branches.find(b => b.id === v.branchId)?.name ?? null

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '0.75rem',
      padding: '0.875rem', borderRadius: '12px',
      backgroundColor: 'var(--bg-surface)',
      border: '1px solid var(--border-default)',
    }}>
      <div style={{
        width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
        backgroundColor: 'var(--accent)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.875rem', fontWeight: 900, color: 'var(--text-on-lime)',
      }}>
        {v.name.charAt(0)}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {v.name}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '2px', flexWrap: 'wrap' }}>
          {v.phone && (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', direction: 'ltr' }}>
              {v.phone}
            </span>
          )}
          {v.source && (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              Â· {sourceLabelAr(v.source)}
              {v.source === 'social' && v.socialPlatform && ` (${socialPlatformLabel(v.socialPlatform)})`}
            </span>
          )}
          {branchName && (
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', backgroundColor: 'var(--bg-surface-hover)', padding: '0.1rem 0.4rem', borderRadius: '5px' }}>
              {branchName}
            </span>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.375rem', flexShrink: 0 }}>
        <Badge variant={v.converted ? 'neon' : 'warning'}>
          {v.converted ? 'Ùâ¦Ø´ØªØ±Ù' : 'Ø²ÙØ§Ø±Ø©'}
        </Badge>
        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', direction: 'ltr' }}>
          {new Date(v.visitDate).toLocaleDateString('ar-EG')}
        </span>
        {!v.converted && (
          <button type="button" onClick={() => onConvert(v)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
              backgroundColor: 'var(--accent)', color: 'var(--text-on-lime)',
              fontSize: '0.68rem', fontWeight: 700,
              padding: '0.25rem 0.5rem', borderRadius: '7px', border: 'none',
              cursor: 'pointer', whiteSpace: 'nowrap',
            }}>
            <ArrowRightLeft size={10} strokeWidth={2.5} />
            ØªØ­ÙÙÙ
          </button>
        )}
      </div>
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   FIELD WRAPPER
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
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
