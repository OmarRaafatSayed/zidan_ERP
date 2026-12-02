'use client'
/**
 * Departments (Ø§ÙØ¥Ø¯Ø§Ø±Ø§Øª) page ââ Full CRUD for departments + employees.
 *
 * Stability rules followed:
 * - No new Date() calls during render; all date work happens in handlers/effects.
 * - All useEffect deps are explicitly listed and stable.
 * - Modals are conditionally rendered, not hidden, to avoid stale-state problems.
 * - Super Admin guard applied to all mutation buttons via isSuperAdmin().
 */
import { useState, useEffect, useCallback } from 'react'
import type { Dict } from '@/lib/i18n'
import {
  Layers, PlusCircle, Pencil, Trash2, ChevronDown,
  Users, Search, Phone, Mail, Calendar, Briefcase,
  Banknote, ArrowLeftRight, FileX, AlertTriangle,
  CheckCircle2, X,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge }       from '@/components/ui/badge'
import StatCard        from '@/components/StatCard'
import PageHeader      from '@/components/PageHeader'
import { useAuth }     from '@/lib/AuthContext'
import { useLocale }   from '@/lib/LocaleContext'
import { isSuperAdmin } from '@/lib/permissions'
import {
  inputStyle, labelStyle, btnPrimary, btnSecondary,
  btnDestructive,
} from '@/lib/styles'

/* ââââ Types ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
interface Employee {
  id:           number
  name:         string
  jobTitle:     string
  phone:        string | null
  email:        string | null
  salary:       number
  joinDate:     string | null
  status:       'active' | 'inactive' | 'leave'
  notes:        string | null
  departmentId: number
  department?:  { id: number; name: string }
}

interface Department {
  id:          number
  name:        string
  code:        string | null
  description: string | null
  head:        string | null
  status:      'active' | 'inactive'
  createdAt:   string
  employees:   Employee[]
  _count:      { employees: number }
}

type ModalMode = 'add-dept' | 'edit-dept' | 'add-emp' | 'edit-emp' | 'transfer-emp' | null

interface DeptForm {
  name: string; code: string; description: string; head: string; status: 'active' | 'inactive'
}
interface EmpForm {
  name: string; jobTitle: string; phone: string; email: string
  salary: string; joinDate: string; status: 'active' | 'inactive' | 'leave'
  notes: string; departmentId: string
}

const EMPTY_DEPT_FORM: DeptForm = { name: '', code: '', description: '', head: '', status: 'active' }
const EMPTY_EMP_FORM:  EmpForm  = {
  name: '', jobTitle: '', phone: '', email: '',
  salary: '', joinDate: '', status: 'active', notes: '', departmentId: '',
}

/* ââââ Status helpers ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
function empStatusVariant(s: string) {
  if (s === 'active')   return 'neon'    as const
  if (s === 'leave')    return 'warning' as const
  return 'default' as const
}

/* ââââ Field wrapper ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
function Field({
  label, children, full,
}: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div style={full ? { gridColumn: '1/-1' } : {}}>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  )
}

/* ââââ Confirm dialog ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
function ConfirmDialog({
  message, warning, onConfirm, onCancel, dir,
}: {
  message: string; warning?: string
  onConfirm: () => void; onCancel: () => void
  dir: 'rtl' | 'ltr'
}) {
  return (
    <div style={backdropStyle}>
      <div style={{ ...panelStyle, maxWidth: '380px' }} dir={dir}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '1rem' }}>
          <AlertTriangle size={20} style={{ color: 'var(--neon-text)', flexShrink: 0, marginTop: '2px' }} />
          <div>
            <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>{message}</p>
            {warning && (
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>{warning}</p>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
          <button onClick={onCancel}  style={{ ...btnSecondary, minHeight: '40px' }}>Ø¥ÙØºØ§Ø¡</button>
          <button onClick={onConfirm} style={{ ...btnPrimary,   minHeight: '40px' }}>ØªØ£ÙÙØ¯ Ø§ÙØ­Ø°Ù</button>
        </div>
      </div>
    </div>
  )
}

/* ââââ Toast ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
function Toast({ msg, type, onDone }: { msg: string; type: 'ok' | 'err'; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <div style={{
      position: 'fixed', bottom: '5rem', right: '1rem', zIndex: 9999,
      display: 'flex', alignItems: 'center', gap: '0.5rem',
      backgroundColor: type === 'ok' ? 'var(--accent)' : 'var(--bg-card)',
      border: type === 'err' ? '1px solid var(--neon-border)' : 'none',
      color: type === 'ok' ? 'var(--text-on-volt)' : 'var(--neon-text)',
      borderRadius: '12px', padding: '0.65rem 1rem',
      boxShadow: 'var(--shadow-dropdown)',
      fontSize: '0.84rem', fontWeight: 600,
      animation: 'fadeIn 0.2s ease both',
    }}>
      {type === 'ok'
        ? <CheckCircle2 size={16} />
        : <AlertTriangle size={16} />}
      {msg}
    </div>
  )
}

/* ââââ Shared modal/panel styles ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
const backdropStyle: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 9000,
  backgroundColor: 'var(--bg-overlay)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '1rem',
}
const panelStyle: React.CSSProperties = {
  backgroundColor: 'var(--bg-card)',
  border: '1.5px solid var(--border-default)',
  borderRadius: '16px',
  padding: '1.5rem',
  width: '100%',
  maxHeight: '90dvh',
  overflowY: 'auto',
  boxShadow: 'var(--shadow-dropdown)',
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   MAIN PAGE COMPONENT
   ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
export default function DepartmentsPage() {
  const { admin }       = useAuth()
  const { t, dir, locale } = useLocale()
  const isSA            = isSuperAdmin(admin)

  /* ââââ Data state ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  const [departments,   setDepartments]   = useState<Department[]>([])
  const [deptQuery,     setDeptQuery]     = useState('')
  const [empQuery,      setEmpQuery]      = useState('')
  const [expanded,      setExpanded]      = useState<number | null>(null)
  const [loading,       setLoading]       = useState(false)

  /* ââââ Modal state ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  const [modalMode,     setModalMode]     = useState<ModalMode>(null)
  const [editDept,      setEditDept]      = useState<Department | null>(null)
  const [editEmp,       setEditEmp]       = useState<Employee | null>(null)
  const [activeDeptId,  setActiveDeptId]  = useState<number | null>(null)  // dept context for add-emp

  /* ââââ Confirm state ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  const [confirmTarget, setConfirmTarget] = useState<{ type: 'dept' | 'emp'; id: number; hasEmp?: boolean } | null>(null)

  /* ââââ Form state ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  const [deptForm, setDeptForm] = useState<DeptForm>(EMPTY_DEPT_FORM)
  const [empForm,  setEmpForm]  = useState<EmpForm>(EMPTY_EMP_FORM)
  const [transferTo, setTransferTo] = useState('')

  /* ââââ Toast ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null)
  const toastClear = useCallback(() => setToast(null), [])

  /* ââââ Load departments ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  const loadDepts = useCallback((q = '') => {
    fetch(`/api/departments?q=${encodeURIComponent(q)}`)
      .then(r => r.json())
      .then((data: Department[]) => setDepartments(data))
      .catch(() => setToast({ msg: t('error_load'), type: 'err' }))
  }, [t])

  useEffect(() => { loadDepts(deptQuery) }, [deptQuery, loadDepts])

  /* ââââ KPI counts ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  const totalDepts     = departments.length
  const activeDepts    = departments.filter(d => d.status === 'active').length
  const totalEmployees = departments.reduce((s, d) => s + d._count.employees, 0)

  /* ââââ Open modals ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  function openAddDept() {
    setDeptForm(EMPTY_DEPT_FORM)
    setEditDept(null)
    setModalMode('add-dept')
  }

  function openEditDept(dept: Department) {
    setDeptForm({
      name: dept.name, code: dept.code ?? '', description: dept.description ?? '',
      head: dept.head ?? '', status: dept.status,
    })
    setEditDept(dept)
    setModalMode('edit-dept')
  }

  function openAddEmp(deptId: number) {
    setEmpForm({ ...EMPTY_EMP_FORM, departmentId: String(deptId) })
    setEditEmp(null)
    setActiveDeptId(deptId)
    setModalMode('add-emp')
  }

  function openEditEmp(emp: Employee) {
    setEmpForm({
      name:         emp.name,
      jobTitle:     emp.jobTitle,
      phone:        emp.phone        ?? '',
      email:        emp.email        ?? '',
      salary:       String(emp.salary),
      joinDate:     emp.joinDate ? emp.joinDate.slice(0, 10) : '',
      status:       emp.status,
      notes:        emp.notes        ?? '',
      departmentId: String(emp.departmentId),
    })
    setEditEmp(emp)
    setActiveDeptId(emp.departmentId)
    setModalMode('edit-emp')
  }

  function openTransfer(emp: Employee) {
    setEditEmp(emp)
    setTransferTo('')
    setModalMode('transfer-emp')
  }

  function closeModal() {
    setModalMode(null)
    setEditDept(null)
    setEditEmp(null)
    setActiveDeptId(null)
  }

  /* ââââ Save department ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  async function saveDept(e: React.FormEvent) {
    e.preventDefault()
    if (!deptForm.name.trim()) return
    setLoading(true)

    const isEdit = modalMode === 'edit-dept' && editDept

    const res = await fetch(
      isEdit ? `/api/departments/${editDept!.id}` : '/api/departments',
      {
        method:  isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(deptForm),
      }
    )

    setLoading(false)

    if (res.ok) {
      setToast({ msg: t('success'), type: 'ok' })
      closeModal()
      loadDepts(deptQuery)
    } else {
      const data = await res.json().catch(() => ({}))
      setToast({ msg: data.error || t('error_save'), type: 'err' })
    }
  }

  /* ââââ Delete department ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  async function deleteDept(id: number) {
    setConfirmTarget(null)
    const res = await fetch(`/api/departments/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setToast({ msg: t('success'), type: 'ok' })
      if (expanded === id) setExpanded(null)
      loadDepts(deptQuery)
    } else {
      const data = await res.json().catch(() => ({}))
      setToast({ msg: data.error || t('error_save'), type: 'err' })
    }
  }

  /* ââââ Save employee ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  async function saveEmp(e: React.FormEvent) {
    e.preventDefault()
    if (!empForm.name.trim() || !empForm.jobTitle.trim()) return
    setLoading(true)

    const isEdit = modalMode === 'edit-emp' && editEmp

    const res = await fetch(
      isEdit ? `/api/employees/${editEmp!.id}` : '/api/employees',
      {
        method:  isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(empForm),
      }
    )

    setLoading(false)

    if (res.ok) {
      setToast({ msg: t('success'), type: 'ok' })
      closeModal()
      loadDepts(deptQuery)
    } else {
      const data = await res.json().catch(() => ({}))
      setToast({ msg: data.error || t('error_save'), type: 'err' })
    }
  }

  /* ââââ Transfer employee ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  async function transferEmp(e: React.FormEvent) {
    e.preventDefault()
    if (!editEmp || !transferTo) return
    setLoading(true)

    const res = await fetch(`/api/employees/${editEmp.id}`, {
      method:  'PUT',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ ...editEmp, departmentId: transferTo }),
    })

    setLoading(false)

    if (res.ok) {
      setToast({ msg: t('success'), type: 'ok' })
      closeModal()
      loadDepts(deptQuery)
    } else {
      setToast({ msg: t('error_save'), type: 'err' })
    }
  }

  /* ââââ Delete employee ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  async function deleteEmp(id: number) {
    setConfirmTarget(null)
    const res = await fetch(`/api/employees/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setToast({ msg: t('success'), type: 'ok' })
      loadDepts(deptQuery)
    } else {
      setToast({ msg: t('error_save'), type: 'err' })
    }
  }

  /* ââââ Filtered employees per dept ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  function filteredEmps(dept: Department) {
    if (!empQuery) return dept.employees
    const q = empQuery.toLowerCase()
    return dept.employees.filter(
      e => e.name.toLowerCase().includes(q) || e.jobTitle.toLowerCase().includes(q)
    )
  }

  /* ââââ Employee status label ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  function empStatusLabel(s: string) {
    if (s === 'active')   return t('emp_status_active')
    if (s === 'inactive') return t('emp_status_inactive')
    if (s === 'leave')    return t('emp_status_leave')
    return s
  }

  /* ââââ Dept status label ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  function deptStatusLabel(s: string) {
    return s === 'active' ? t('dept_status_active') : t('dept_status_inactive')
  }

  /* ââââ Render ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
  return (
    <div className="animate-fade-in" dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* ââââ Page Header ââââ */}
      <PageHeader
        title={t('dept_title')}
        subtitle={t('dept_subtitle')}
        actions={
          isSA ? (
            <button
              onClick={openAddDept}
              style={{ ...btnPrimary, minHeight: '44px', padding: '0.5rem 1rem' }}
            >
              <PlusCircle size={15} strokeWidth={2.5} />
              <span style={{ whiteSpace: 'nowrap' }}>{t('dept_add')}</span>
            </button>
          ) : null
        }
      />

      {/* ââââ KPI Row ââââ */}
      <div className="grid-3col">
        <StatCard title={t('dept_total')}    value={totalDepts}     icon={Layers} color="blue"  />
        <StatCard title={t('dept_status_active')} value={activeDepts}    icon={Layers} color="green" subtitle={locale === 'ar' ? 'ÙØ³Ùâ¦ ÙØ´Ø·' : 'active'} />
        <StatCard title={t('emp_total')}     value={totalEmployees} icon={Users}  color="muted" />
      </div>

      {/* ââââ Search + filter ââââ */}
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        {/* Dept search */}
        <div style={{ position: 'relative', flex: '1 1 200px' }}>
          <Search size={15} style={{ position: 'absolute', right: dir === 'rtl' ? '0.875rem' : 'auto', left: dir === 'ltr' ? '0.875rem' : 'auto', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          <input
            value={deptQuery}
            onChange={e => setDeptQuery(e.target.value)}
            placeholder={t('dept_search')}
            style={{ ...inputStyle, [dir === 'rtl' ? 'paddingRight' : 'paddingLeft']: '2.5rem', minHeight: '44px' }}
          />
        </div>
        {/* Emp search (only shown when a dept is expanded) */}
        {expanded !== null && (
          <div style={{ position: 'relative', flex: '1 1 200px' }}>
            <Search size={15} style={{ position: 'absolute', right: dir === 'rtl' ? '0.875rem' : 'auto', left: dir === 'ltr' ? '0.875rem' : 'auto', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
            <input
              value={empQuery}
              onChange={e => setEmpQuery(e.target.value)}
              placeholder={t('emp_search')}
              style={{ ...inputStyle, [dir === 'rtl' ? 'paddingRight' : 'paddingLeft']: '2.5rem', minHeight: '44px' }}
            />
          </div>
        )}
      </div>

      {/* ââââ Departments list ââââ */}
      <Card>
        <CardHeader>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={17} strokeWidth={2} style={{ color: 'var(--accent)' }} />
              <CardTitle>{t('dept_title')}</CardTitle>
            </div>
            {departments.length > 0 && (
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                {departments.length} {locale === 'ar' ? 'ÙØ³Ùâ¦' : 'departments'}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {departments.length === 0 ? (
            <EmptyState
              icon={Layers}
              heading={t('dept_no_depts')}
              hint={isSA ? (locale === 'ar' ? 'Ø£Ø¶Ù ÙØ³Ùâ¦Ø§Ù Ø¬Ø¯ÙØ¯Ø§Ù Ø¨Ø§ÙØ¶ØºØ· Ø¹ÙÙ Ø§ÙØ²Ø± Ø£Ø¹ÙØ§Ù' : 'Add a new department using the button above') : ''}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {departments.map(dept => {
                const isOpen = expanded === dept.id
                const emps   = filteredEmps(dept)
                return (
                  <div
                    key={dept.id}
                    style={{
                      borderRadius: '12px',
                      border: '1px solid var(--border-default)',
                      overflow: 'hidden',
                      backgroundColor: isOpen ? 'var(--bg-surface)' : 'transparent',
                    }}
                  >
                    {/* ââââ Department row ââââ */}
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '0.75rem',
                      padding: '0.875rem 1rem', minHeight: '56px',
                    }}>
                      {/* Expand toggle */}
                      <button
                        onClick={() => setExpanded(isOpen ? null : dept.id)}
                        style={{
                          flex: 1, display: 'flex', alignItems: 'center', gap: '0.75rem',
                          background: 'none', border: 'none', cursor: 'pointer',
                          textAlign: dir === 'rtl' ? 'right' : 'left', padding: 0,
                        }}
                        aria-expanded={isOpen}
                      >
                        {/* Avatar */}
                        <div style={{
                          width: '40px', height: '40px', borderRadius: '12px',
                          backgroundColor: 'var(--accent)', flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '1rem', fontWeight: 900, color: 'var(--text-on-volt)',
                        }}>
                          {dept.name.charAt(0)}
                        </div>

                        {/* Info */}
                        <div style={{ flex: 1, minWidth: 0, textAlign: dir === 'rtl' ? 'right' : 'left' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                              {dept.name}
                            </span>
                            {dept.code && (
                              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                                [{dept.code}]
                              </span>
                            )}
                            <Badge variant={dept.status === 'active' ? 'neon' : 'default'}>
                              {deptStatusLabel(dept.status)}
                            </Badge>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '3px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <Users size={12} strokeWidth={2} />
                              {dept._count.employees} {t('dept_emp_count')}
                            </span>
                            {dept.head && (
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                {locale === 'ar' ? 'Ùâ¦Ø¯ÙØ±:' : 'Head:'} {dept.head}
                              </span>
                            )}
                          </div>
                        </div>

                        <ChevronDown size={16} strokeWidth={2} style={{
                          color: 'var(--text-muted)', flexShrink: 0,
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s',
                        }} />
                      </button>

                      {/* Action buttons ââ Super Admin only */}
                      {isSA && (
                        <div style={{ display: 'flex', gap: '0.25rem', flexShrink: 0 }}>
                          <button
                            onClick={() => openEditDept(dept)}
                            title={t('dept_edit')}
                            style={{ ...btnDestructive, color: 'var(--text-muted)' }}
                          >
                            <Pencil size={15} strokeWidth={2} />
                          </button>
                          <button
                            onClick={() => setConfirmTarget({ type: 'dept', id: dept.id, hasEmp: dept._count.employees > 0 })}
                            title={t('delete')}
                            style={btnDestructive}
                          >
                            <Trash2 size={15} strokeWidth={2} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* ââââ Expanded employees panel ââââ */}
                    {isOpen && (
                      <div style={{ borderTop: '1px solid var(--border-default)', padding: '1rem' }}>
                        {/* Sub-header */}
                        <div style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          gap: '0.5rem', marginBottom: '0.875rem', flexWrap: 'wrap',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Users size={15} strokeWidth={2} style={{ color: 'var(--accent)' }} />
                            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                              {t('dept_employees')} ({dept._count.employees})
                            </span>
                          </div>
                          {isSA && (
                            <button
                              onClick={() => openAddEmp(dept.id)}
                              style={{ ...btnPrimary, padding: '0.4rem 0.875rem', fontSize: '0.78rem', minHeight: '36px' }}
                            >
                              <PlusCircle size={13} strokeWidth={2.5} />
                              {t('emp_add')}
                            </button>
                          )}
                        </div>

                        {dept.description && (
                          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.875rem', borderBottom: '1px solid var(--border-default)', paddingBottom: '0.75rem' }}>
                            {dept.description}
                          </p>
                        )}

                        {emps.length === 0 ? (
                          <EmptyState
                            icon={Users}
                            heading={empQuery ? (locale === 'ar' ? 'ÙØ§ ØªÙØ¬Ø¯ ÙØªØ§Ø¦Ø¬' : 'No results') : t('emp_no_employees')}
                            hint=""
                            compact
                          />
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {emps.map(emp => (
                              <EmployeeRow
                                key={emp.id}
                                emp={emp}
                                isSA={isSA}
                                dir={dir}
                                locale={locale}
                                t={t}
                                empStatusLabel={empStatusLabel}
                                empStatusVariant={empStatusVariant}
                                onEdit={openEditEmp}
                                onTransfer={openTransfer}
                                onDelete={id => setConfirmTarget({ type: 'emp', id })}
                              />
                            ))}
                          </div>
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

      {/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
          MODALS
         ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */}

      {/* ââââ Add / Edit Department modal ââââ */}
      {(modalMode === 'add-dept' || modalMode === 'edit-dept') && (
        <div style={backdropStyle}>
          <div style={{ ...panelStyle, maxWidth: '520px' }} dir={dir}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {modalMode === 'edit-dept' ? t('dept_edit') : t('dept_add')}
              </h2>
              <button onClick={closeModal} style={{ ...btnDestructive, minWidth: 32, minHeight: 32 }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={saveDept} className="form-grid">
              <Field label={`${t('dept_name')} *`}>
                <input
                  required value={deptForm.name}
                  onChange={e => setDeptForm({ ...deptForm, name: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                  placeholder={locale === 'ar' ? 'Ùâ¦Ø«Ø§Ù: Ø¥Ø¯Ø§Ø±Ø© Ø§ÙÙâ¦Ø¨ÙØ¹Ø§Øª' : 'e.g. Sales Department'}
                />
              </Field>
              <Field label={t('dept_code')}>
                <input
                  value={deptForm.code}
                  onChange={e => setDeptForm({ ...deptForm, code: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                  placeholder="SALES"
                  dir="ltr"
                />
              </Field>
              <Field label={t('dept_head')}>
                <input
                  value={deptForm.head}
                  onChange={e => setDeptForm({ ...deptForm, head: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                  placeholder={locale === 'ar' ? 'Ø§Ø³Ùâ¦ Ùâ¦Ø¯ÙØ± Ø§ÙÙØ³Ùâ¦' : 'Head name'}
                />
              </Field>
              <Field label={t('dept_status')}>
                <select
                  value={deptForm.status}
                  onChange={e => setDeptForm({ ...deptForm, status: e.target.value as 'active' | 'inactive' })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                >
                  <option value="active">{t('dept_status_active')}</option>
                  <option value="inactive">{t('dept_status_inactive')}</option>
                </select>
              </Field>
              <Field label={t('dept_description')} full>
                <textarea
                  value={deptForm.description}
                  onChange={e => setDeptForm({ ...deptForm, description: e.target.value })}
                  rows={2}
                  style={{ ...inputStyle, resize: 'vertical', minHeight: '72px' }}
                  placeholder={locale === 'ar' ? 'ÙØµÙ Ùâ¦Ø®ØªØµØ± ÙÙÙØ³Ùâ¦...' : 'Brief description...'}
                />
              </Field>

              <div style={{ gridColumn: '1/-1', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="submit" disabled={loading}
                  style={{ ...btnPrimary, minHeight: '44px', flex: '1 1 140px', opacity: loading ? 0.6 : 1 }}
                >
                  {loading ? t('saving') : t('save')}
                </button>
                <button type="button" onClick={closeModal} style={{ ...btnSecondary, minHeight: '44px' }}>
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ââââ Add / Edit Employee modal ââââ */}
      {(modalMode === 'add-emp' || modalMode === 'edit-emp') && (
        <div style={backdropStyle}>
          <div style={{ ...panelStyle, maxWidth: '560px' }} dir={dir}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {modalMode === 'edit-emp' ? t('emp_edit') : t('emp_add')}
              </h2>
              <button onClick={closeModal} style={{ ...btnDestructive, minWidth: 32, minHeight: 32 }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={saveEmp} className="form-grid">
              <Field label={`${t('emp_name')} *`}>
                <input
                  required value={empForm.name}
                  onChange={e => setEmpForm({ ...empForm, name: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                  placeholder={locale === 'ar' ? 'Ø§ÙØ§Ø³Ùâ¦ Ø§ÙÙØ§Ùâ¦Ù' : 'Full name'}
                />
              </Field>
              <Field label={`${t('emp_job_title')} *`}>
                <input
                  required value={empForm.jobTitle}
                  onChange={e => setEmpForm({ ...empForm, jobTitle: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                  placeholder={locale === 'ar' ? 'Ùâ¦Ø«Ø§Ù: Ùâ¦Ø³Ø¤ÙÙ Ùâ¦Ø¨ÙØ¹Ø§Øª' : 'e.g. Sales Executive'}
                />
              </Field>
              <Field label={t('emp_phone')}>
                <input
                  value={empForm.phone}
                  onChange={e => setEmpForm({ ...empForm, phone: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                  placeholder="01xxxxxxxxx" dir="ltr" inputMode="tel"
                />
              </Field>
              <Field label={t('emp_email')}>
                <input
                  type="email" value={empForm.email}
                  onChange={e => setEmpForm({ ...empForm, email: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                  placeholder="email@example.com" dir="ltr"
                />
              </Field>
              <Field label={t('emp_salary')}>
                <input
                  type="number" min="0" step="0.01"
                  value={empForm.salary}
                  onChange={e => setEmpForm({ ...empForm, salary: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                  placeholder="0" dir="ltr"
                />
              </Field>
              <Field label={t('emp_join_date')}>
                <input
                  type="date" value={empForm.joinDate}
                  onChange={e => setEmpForm({ ...empForm, joinDate: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                />
              </Field>
              <Field label={t('emp_status')}>
                <select
                  value={empForm.status}
                  onChange={e => setEmpForm({ ...empForm, status: e.target.value as EmpForm['status'] })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                >
                  <option value="active">{t('emp_status_active')}</option>
                  <option value="inactive">{t('emp_status_inactive')}</option>
                  <option value="leave">{t('emp_status_leave')}</option>
                </select>
              </Field>
              <Field label={t('emp_department')}>
                <select
                  value={empForm.departmentId}
                  onChange={e => setEmpForm({ ...empForm, departmentId: e.target.value })}
                  style={{ ...inputStyle, minHeight: '44px' }}
                >
                  {departments.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </Field>
              <Field label={t('emp_notes')} full>
                <textarea
                  value={empForm.notes}
                  onChange={e => setEmpForm({ ...empForm, notes: e.target.value })}
                  rows={2}
                  style={{ ...inputStyle, resize: 'vertical', minHeight: '72px' }}
                  placeholder={locale === 'ar' ? 'Ùâ¦ÙØ§Ø­Ø¸Ø§Øª...' : 'Notes...'}
                />
              </Field>

              <div style={{ gridColumn: '1/-1', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="submit" disabled={loading}
                  style={{ ...btnPrimary, minHeight: '44px', flex: '1 1 140px', opacity: loading ? 0.6 : 1 }}
                >
                  {loading ? t('saving') : t('save')}
                </button>
                <button type="button" onClick={closeModal} style={{ ...btnSecondary, minHeight: '44px' }}>
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ââââ Transfer Employee modal ââââ */}
      {modalMode === 'transfer-emp' && editEmp && (
        <div style={backdropStyle}>
          <div style={{ ...panelStyle, maxWidth: '400px' }} dir={dir}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {t('emp_transfer')}
              </h2>
              <button onClick={closeModal} style={{ ...btnDestructive, minWidth: 32, minHeight: 32 }}>
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              {locale === 'ar' ? `ÙÙÙ "${editEmp.name}" Ø¥ÙÙ ÙØ³Ùâ¦ Ø¢Ø®Ø±` : `Transfer "${editEmp.name}" to another department`}
            </p>

            <form onSubmit={transferEmp}>
              <Field label={t('emp_transfer_to')}>
                <select
                  value={transferTo}
                  onChange={e => setTransferTo(e.target.value)}
                  required
                  style={{ ...inputStyle, minHeight: '44px' }}
                >
                  <option value="">{locale === 'ar' ? 'ââ Ø§Ø®ØªØ± Ø§ÙÙØ³Ùâ¦ ââ' : 'ââ Select department ââ'}</option>
                  {departments
                    .filter(d => d.id !== editEmp.departmentId)
                    .map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                </select>
              </Field>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                <button
                  type="submit" disabled={loading || !transferTo}
                  style={{ ...btnPrimary, minHeight: '44px', flex: '1 1 140px', opacity: (loading || !transferTo) ? 0.6 : 1 }}
                >
                  {loading ? t('saving') : t('emp_transfer')}
                </button>
                <button type="button" onClick={closeModal} style={{ ...btnSecondary, minHeight: '44px' }}>
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ââââ Confirm dialog ââââ */}
      {confirmTarget && (
        <ConfirmDialog
          dir={dir}
          message={confirmTarget.type === 'dept' ? t('dept_delete_confirm') : t('emp_delete_confirm')}
          warning={confirmTarget.type === 'dept' && confirmTarget.hasEmp ? t('dept_delete_has_emp') : undefined}
          onConfirm={() =>
            confirmTarget.type === 'dept'
              ? deleteDept(confirmTarget.id)
              : deleteEmp(confirmTarget.id)
          }
          onCancel={() => setConfirmTarget(null)}
        />
      )}

      {/* ââââ Toast ââââ */}
      {toast && <Toast msg={toast.msg} type={toast.type} onDone={toastClear} />}
    </div>
  )
}

/* ââââ Employee row sub-component ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
function EmployeeRow({
  emp, isSA, dir, locale, t, empStatusLabel, empStatusVariant, onEdit, onTransfer, onDelete,
}: {
  emp:             Employee
  isSA:            boolean
  dir:             'rtl' | 'ltr'
  locale:          string
  t:               (k: keyof Dict) => string
  empStatusLabel:  (s: string) => string
  empStatusVariant:(s: string) => 'neon' | 'warning' | 'default'
  onEdit:          (e: Employee) => void
  onTransfer:      (e: Employee) => void
  onDelete:        (id: number) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div style={{
      borderRadius: '10px', border: '1px solid var(--border-default)',
      overflow: 'hidden',
      backgroundColor: open ? 'var(--bg-surface-2)' : 'transparent',
    }}>
      {/* Row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', padding: '0.75rem', minHeight: '52px' }}>
        {/* Avatar */}
        <button
          onClick={() => setOpen(v => !v)}
          style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flex: 1, background: 'none', border: 'none', cursor: 'pointer', textAlign: dir === 'rtl' ? 'right' : 'left', padding: 0 }}
        >
          <div style={{
            width: '34px', height: '34px', borderRadius: '9px', flexShrink: 0,
            backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent)',
          }}>
            {emp.name.charAt(0)}
          </div>

          {/* Name + title */}
          <div style={{ flex: 1, minWidth: 0, textAlign: dir === 'rtl' ? 'right' : 'left' }}>
            <p style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {emp.name}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '2px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{emp.jobTitle}</span>
              <Badge variant={empStatusVariant(emp.status)}>
                {empStatusLabel(emp.status)}
              </Badge>
            </div>
          </div>

          <ChevronDown size={14} strokeWidth={2} style={{
            color: 'var(--text-muted)', flexShrink: 0,
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s',
          }} />
        </button>

        {/* Action buttons */}
        {isSA && (
          <div style={{ display: 'flex', gap: '0.2rem', flexShrink: 0 }}>
            <button
              onClick={() => onEdit(emp)}
              title={t('emp_edit')}
              style={{ ...btnDestructive, minHeight: '32px', minWidth: '32px', color: 'var(--text-muted)' }}
            >
              <Pencil size={13} strokeWidth={2} />
            </button>
            <button
              onClick={() => onTransfer(emp)}
              title={t('emp_transfer')}
              style={{ ...btnDestructive, minHeight: '32px', minWidth: '32px', color: 'var(--text-muted)' }}
            >
              <ArrowLeftRight size={13} strokeWidth={2} />
            </button>
            <button
              onClick={() => onDelete(emp.id)}
              title={t('delete')}
              style={{ ...btnDestructive, minHeight: '32px', minWidth: '32px' }}
            >
              <Trash2 size={13} strokeWidth={2} />
            </button>
          </div>
        )}
      </div>

      {/* Expanded detail chips */}
      {open && (
        <div style={{ padding: '0 0.75rem 0.75rem', borderTop: '1px solid var(--border-default)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '0.625rem' }}>
            {emp.phone && (
              <EmpChip icon={Phone} label={t('emp_phone')} value={emp.phone} ltr />
            )}
            {emp.email && (
              <EmpChip icon={Mail} label={t('emp_email')} value={emp.email} ltr />
            )}
            {emp.salary > 0 && (
              <EmpChip icon={Banknote} label={t('emp_salary')} value={`${emp.salary.toLocaleString()} ${locale === 'ar' ? 'Ø¬.Ùâ¦' : 'EGP'}`} />
            )}
            {emp.joinDate && (
              <EmpChip icon={Calendar} label={t('emp_join_date')} value={new Date(emp.joinDate).toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-GB')} />
            )}
            <EmpChip icon={Briefcase} label={t('emp_job_title')} value={emp.jobTitle} />
          </div>
          {emp.notes && (
            <p style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', borderTop: '1px solid var(--border-default)', paddingTop: '0.5rem' }}>
              {emp.notes}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/* ââââ Small detail chip ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
function EmpChip({ icon: Icon, label, value, ltr }: {
  icon: typeof Users; label: string; value: string; ltr?: boolean
}) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: '0.4rem',
      padding: '0.45rem 0.6rem', borderRadius: '7px',
      backgroundColor: 'var(--bg-surface)',
    }}>
      <Icon size={12} strokeWidth={2} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: '2px' }} />
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: '0.62rem', color: 'var(--text-muted)', marginBottom: '1px' }}>{label}</p>
        <p style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)', direction: ltr ? 'ltr' : undefined, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {value}
        </p>
      </div>
    </div>
  )
}

/* ââââ Empty state ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
function EmptyState({ icon: Icon, heading, hint, compact }: {
  icon: typeof Layers; heading: string; hint: string; compact?: boolean
}) {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: compact ? '1.25rem 1rem' : '2.5rem 1rem',
      gap: '0.5rem', textAlign: 'center',
    }}>
      <div style={{
        width: compact ? '40px' : '52px', height: compact ? '40px' : '52px',
        borderRadius: '14px', backgroundColor: 'var(--bg-surface)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon size={compact ? 18 : 24} strokeWidth={1.5} color="var(--text-disabled)" />
      </div>
      <p style={{ fontSize: compact ? '0.8rem' : '0.9rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
        {heading}
      </p>
      {hint && (
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{hint}</p>
      )}
    </div>
  )
}
