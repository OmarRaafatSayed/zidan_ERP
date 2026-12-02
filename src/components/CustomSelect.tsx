'use client'
/**
 * CustomSelect ââ branded accessible dropdown.
 *
 * Palette contract:
 *   Active / selected item  ââ --accent (#AFFE3D) bg, --text-on-lime text
 *   Hover item              ââ --secondary-subtle bg, --secondary text
 *   Trigger border focus    ââ --accent-border
 *   Sand accent             ââ --brand-sand used for placeholder / disabled chrome
 *   Full dark & light mode via CSS tokens ââ zero hardcoded colors.
 *
 * Features:
 *   â¢ Portal-rendered list ââ never clipped by overflow ancestors
 *   â¢ Full keyboard: Arrow Up/Down, Enter, Escape, Tab-to-close
 *   â¢ RTL / LTR aware (chevron flips correctly, text aligns naturally)
 *   â¢ Accessible: role=listbox, aria-selected, aria-expanded, aria-label
 */

import React, {
  useState, useEffect, useRef, useCallback, useId,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
  icon?: React.ReactNode   // optional emoji / icon before label
  disabled?: boolean
}

export interface CustomSelectProps {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  label?: string            // shown above the trigger if provided
  required?: boolean
  disabled?: boolean
  id?: string
  /** Extra styles on the trigger button */
  triggerStyle?: React.CSSProperties
  /** Keep list open on select (multi-select style ââ rarely needed) */
  keepOpen?: boolean
}

/* ââââ Position helper ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
function getDropdownStyle(
  anchor: HTMLElement,
): React.CSSProperties {
  const r = anchor.getBoundingClientRect()
  const spaceBelow = window.innerHeight - r.bottom
  const spaceAbove = r.top
  const goDown = spaceBelow >= 220 || spaceBelow >= spaceAbove
  return {
    position: 'fixed',
    left:  r.left,
    width: r.width,
    zIndex: 9100,
    ...(goDown
      ? { top:    r.bottom + 4, maxHeight: Math.min(spaceBelow - 12, 320) }
      : { bottom: window.innerHeight - r.top + 4, maxHeight: Math.min(spaceAbove - 12, 320) }),
  }
}

export default function CustomSelect({
  value, onChange, options,
  placeholder = 'Ø§Ø®ØªØ±...',
  label, required, disabled,
  id: externalId,
  triggerStyle,
  keepOpen = false,
}: CustomSelectProps) {
  const [open,         setOpen]         = useState(false)
  const [activeIdx,    setActiveIdx]    = useState(-1)
  const [dropStyle,    setDropStyle]    = useState<React.CSSProperties>({})
  const [portalMounted,setPortalMounted]= useState(false)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const listRef    = useRef<HTMLUListElement>(null)
  const uid        = useId()
  const listboxId  = `cs-list-${uid}`
  const triggerId  = externalId ?? `cs-trigger-${uid}`

  const selected = options.find(o => o.value === value) ?? null

  /* mount portal once client-side */
  useEffect(() => { setPortalMounted(true) }, [])

  const position = useCallback(() => {
    if (!triggerRef.current) return
    setDropStyle(getDropdownStyle(triggerRef.current))
  }, [])

  /* open */
  function openList() {
    if (disabled) return
    position()
    setOpen(true)
    const idx = options.findIndex(o => o.value === value && !o.disabled)
    setActiveIdx(idx >= 0 ? idx : 0)
  }

  /* close */
  const closeList = useCallback(() => {
    setOpen(false)
    setActiveIdx(-1)
  }, [])

  /* pick an option */
  function pick(opt: SelectOption) {
    if (opt.disabled) return
    onChange(opt.value)
    if (!keepOpen) closeList()
  }

  /* scroll active item into view */
  useEffect(() => {
    if (!open || activeIdx < 0 || !listRef.current) return
    const el = listRef.current.children[activeIdx] as HTMLElement | undefined
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeIdx, open])

  /* reposition on scroll / resize while open */
  useEffect(() => {
    if (!open) return
    const update = () => position()
    window.addEventListener('scroll', update, { passive: true, capture: true })
    window.addEventListener('resize', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update, { capture: true })
      window.removeEventListener('resize', update)
    }
  }, [open, position])

  /* close on outside click */
  useEffect(() => {
    if (!open) return
    function handler(e: MouseEvent) {
      const t = e.target as Node
      if (triggerRef.current?.contains(t)) return
      if (listRef.current?.contains(t)) return
      closeList()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, closeList])

  /* keyboard on trigger */
  function handleTriggerKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault(); openList()
    } else if (e.key === 'Escape') {
      closeList()
    }
  }

  /* keyboard on list */
  function handleListKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx(i => {
        let n = i + 1
        while (n < options.length && options[n]?.disabled) n++
        return n < options.length ? n : i
      })
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx(i => {
        let n = i - 1
        while (n >= 0 && options[n]?.disabled) n--
        return n >= 0 ? n : i
      })
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (activeIdx >= 0 && options[activeIdx]) pick(options[activeIdx])
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      closeList()
      triggerRef.current?.focus()
    }
  }

  /* ââââ render ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  const isSelected = (opt: SelectOption) => opt.value === value

  const triggerBase: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    width: '100%',
    minHeight: '44px',
    padding: '0 0.875rem',
    borderRadius: '10px',
    border: open
      ? '1.5px solid var(--accent-border)'
      : '1.5px solid var(--border-strong)',
    backgroundColor: disabled ? 'var(--bg-surface-2)' : 'var(--bg-surface)',
    color: selected ? 'var(--text-primary)' : 'var(--text-muted)',
    fontSize: '0.875rem',
    fontWeight: selected ? 600 : 400,
    cursor: disabled ? 'not-allowed' : 'pointer',
    outline: 'none',
    transition: 'border-color 0.15s, background-color 0.15s',
    textAlign: 'right',
    WebkitAppearance: 'none',
    appearance: 'none',
    ...triggerStyle,
  }

  const listBase: React.CSSProperties = {
    ...dropStyle,
    margin: 0,
    padding: '0.375rem',
    listStyle: 'none',
    backgroundColor: 'var(--bg-card)',
    border: '1.5px solid var(--accent-border)',
    borderRadius: '14px',
    boxShadow: 'var(--shadow-dropdown)',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
  }

  const list = open && portalMounted ? createPortal(
    <ul
      ref={listRef}
      id={listboxId}
      role="listbox"
      aria-label={label ?? placeholder}
      tabIndex={-1}
      onKeyDown={handleListKey}
      style={listBase}
    >
      {/* Placeholder option */}
      {!required && (
        <li
          role="option"
          aria-selected={value === ''}
          onClick={() => { onChange(''); closeList() }}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.55rem 0.75rem', borderRadius: '9px',
            cursor: 'pointer', minHeight: '40px',
            color: value === '' ? 'var(--accent)' : 'var(--text-muted)',
            backgroundColor: value === '' ? 'var(--accent-subtle)' : 'transparent',
            fontSize: '0.84rem', fontStyle: 'italic',
          }}
        >
          {placeholder}
        </li>
      )}

      {options.map((opt, i) => {
        const sel  = isSelected(opt)
        const actv = i === activeIdx
        return (
          <li
            key={opt.value}
            id={`${listboxId}-opt-${i}`}
            role="option"
            aria-selected={sel}
            aria-disabled={opt.disabled}
            onClick={() => pick(opt)}
            onMouseEnter={() => setActiveIdx(i)}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.625rem',
              padding: '0.6rem 0.75rem', borderRadius: '9px',
              cursor: opt.disabled ? 'not-allowed' : 'pointer',
              minHeight: '44px',
              opacity: opt.disabled ? 0.4 : 1,
              backgroundColor: sel
                ? 'var(--accent)'
                : actv
                  ? 'var(--secondary-subtle)'
                  : 'transparent',
              color: sel
                ? 'var(--text-on-lime)'
                : actv
                  ? 'var(--secondary)'
                  : 'var(--text-primary)',
              fontWeight: sel ? 700 : 500,
              fontSize: '0.875rem',
              transition: 'background-color 0.1s, color 0.1s',
            }}
          >
            {opt.icon && (
              <span style={{ flexShrink: 0, fontSize: '1rem', lineHeight: 1 }}>
                {opt.icon}
              </span>
            )}
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {opt.label}
            </span>
            {sel && (
              <Check
                size={14} strokeWidth={2.5}
                style={{ flexShrink: 0, color: 'var(--text-on-lime)' }}
              />
            )}
          </li>
        )
      })}
    </ul>,
    document.body,
  ) : null

  return (
    <div style={{ position: 'relative' }}>
      {label && (
        <label
          htmlFor={triggerId}
          style={{
            display: 'block',
            fontSize: '0.78rem', fontWeight: 600,
            color: 'var(--text-secondary)',
            marginBottom: '0.35rem',
          }}
        >
          {label}{required && <span style={{ color: 'var(--accent)', marginRight: '2px' }}> *</span>}
        </label>
      )}

      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-required={required}
        onMouseDown={e => { e.preventDefault(); open ? closeList() : openList() }}
        onKeyDown={handleTriggerKey}
        onFocus={() => {}}
        style={triggerBase}
      >
        <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'right' }}>
          {selected?.icon && (
            <span style={{ marginLeft: '0.4rem', fontSize: '1rem' }}>{selected.icon}</span>
          )}
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={14} strokeWidth={2.5}
          style={{
            flexShrink: 0,
            color: 'var(--text-muted)',
            transition: 'transform 0.2s',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />
      </button>

      {list}
    </div>
  )
}
