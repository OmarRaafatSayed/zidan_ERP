﻿'use client'
import { useEffect, useState } from 'react'
import {
  Users, ClipboardList, Banknote, TrendingUp, TrendingDown,
  ShoppingBag, Eye, Building2, Wallet, UserCheck,
  RefreshCw, Megaphone, UserPlus, BarChart2, PieChart,
  Receipt, Target,
} from 'lucide-react'
import StatCard from '@/components/StatCard'
import PageHeader from '@/components/PageHeader'
import type { MonthlyReport } from '@/lib/reportMetrics'
import { useLocale } from '@/lib/LocaleContext'
import {
  buildPeriod, timeElapsedPct, computeGoalRows,
  type Timeframe, type GoalTargetMap, type GoalStatus,
} from '@/lib/goalMetrics'

/* ══════════════════════════════════════════════════════════════
   Types
══════════════════════════════════════════════════════════════ */
interface Stats {
  month: number; year: number
  branchStats: { id: number; name: string; year: string | null; activeSubscriptions: number }[]
  totalPlayers: number
  subscriptionIncome: number; totalSubscriptions: number
  sideIncomeTotal: number; totalIncome: number
  expensesBreakdown: { id: number; name: string; calculatedAmount: number }[]
  totalExpenses: number
  staffPayroll: { id: number; name: string; role: string; base: number; bonus: number; total: number }[]
  totalSalaries: number; netProfit: number
  visitors: { total: number; converted: number; conversionRate: string }
  report: MonthlyReport
}

type DashTab = 'overview' | 'finance' | 'perf'

const MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']

/* ══════════════════════════════════════════════════════════════
   Dashboard root
══════════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const { t, dir, monthName } = useLocale()
  const [month,   setMonth]   = useState(1)
  const [year,    setYear]    = useState(2025)
  const [stats,   setStats]   = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab,     setTab]     = useState<DashTab>('overview')
  const [ready,   setReady]   = useState(false)

  const TAB_CONFIG: { key: DashTab; label: string; icon: typeof BarChart2 }[] = [
    { key: 'overview', label: t('dash_tab_overview'), icon: BarChart2  },
    { key: 'finance',  label: t('dash_tab_finance'),  icon: Banknote   },
    { key: 'perf',     label: 'الفروع والأداء',        icon: Building2  },
  ]

  useEffect(() => {
    const d = new Date()
    setMonth(d.getMonth() + 1)
    setYear(d.getFullYear())
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    setLoading(true)
    fetch(`/api/stats?month=${month}&year=${year}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { setStats(d && typeof d === 'object' && 'report' in d ? d : null); setLoading(false) })
      .catch(() => { setStats(null); setLoading(false) })
  }, [ready, month, year])

  return (
    <div className="animate-fade-in" dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <PageHeader
        title={t('dash_title')}
        subtitle={`${monthName(month)} ${year} · ${t('dash_subtitle')}`}
        month={month} year={year}
        onMonthChange={setMonth} onYearChange={setYear}
      />

      {/* Tab strip */}
      <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <div style={{
          display: 'inline-flex', gap: '4px', padding: '4px',
          backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)',
          borderRadius: '14px', minWidth: 'max-content',
        }}>
          {TAB_CONFIG.map(({ key, label, icon: Icon }) => {
            const active = tab === key
            return (
              <button key={key} onClick={() => setTab(key)} style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.5rem 1.1rem', borderRadius: '10px',
                fontSize: '0.84rem', fontWeight: 700,
                border: 'none', cursor: 'pointer', minHeight: '40px',
                backgroundColor: active ? 'var(--accent)' : 'transparent',
                color: active ? 'var(--text-on-volt)' : 'var(--text-secondary)',
                transition: 'background-color 0.15s, color 0.15s',
                whiteSpace: 'nowrap', fontFamily: 'inherit',
              }}>
                <Icon size={13} strokeWidth={2.5} />
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <TabSkeleton />
      ) : !stats ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {t('error_load')}
        </div>
      ) : (
        <>
          {tab === 'overview' && <OverviewTab stats={stats} month={month} year={year} />}
          {tab === 'finance'  && <FinanceTab  stats={stats} />}
          {tab === 'perf'     && <PerfTab     stats={stats} />}
        </>
      )}
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   TAB 1 — نظرة عامة  (Overview + inline goals tracker)
══════════════════════════════════════════════════════════════ */
function OverviewTab({ stats, month, year }: { stats: Stats; month: number; year: number }) {
  const { t } = useLocale()
  const r = stats.report
  const profitable = r.netProfit >= 0
  const convPct = r.acquisitionFromVisits.percentage
  const retPct  = r.customerRetention.percentage

  // Goals state
  const [timeframe, setTimeframe] = useState<Timeframe>('monthly')
  const [gYear,    setGYear]    = useState(year)
  const [gMonth,   setGMonth]   = useState(month)
  const [gQuarter, setGQuarter] = useState(Math.ceil(month / 3))
  const [targets,  setTargets]  = useState<GoalTargetMap>({})
  const [actuals,  setActuals]  = useState<GoalTargetMap>({})
  const [gLoading, setGLoading] = useState(true)
  const [nowMs,    setNowMs]    = useState(0)

  useEffect(() => { setNowMs(Date.now()) }, [])
  useEffect(() => { setGYear(year); setGMonth(month); setGQuarter(Math.ceil(month / 3)) }, [year, month])

  const period = buildPeriod(timeframe, gYear, gMonth, gQuarter)

  useEffect(() => {
    setGLoading(true)
    Promise.all([
      fetch(`/api/goals?timeframe=${timeframe}&period=${encodeURIComponent(period)}`),
      fetch(`/api/goals/actuals?timeframe=${timeframe}&period=${encodeURIComponent(period)}`),
    ]).then(async ([tr, ar]) => {
      if (tr.ok) { const d = await tr.json(); setTargets(d.targets) }
      if (ar.ok) { const d = await ar.json(); setActuals(d.actuals) }
      setGLoading(false)
    }).catch(() => setGLoading(false))
  }, [timeframe, period])

  const rows           = computeGoalRows(targets, actuals)
  const rowsWithTarget = rows.filter(row => row.target !== null)
  const timeElapsed    = nowMs > 0 ? timeElapsedPct(timeframe, period, nowMs) : 0
  const overallPct     = rowsWithTarget.length > 0
    ? parseFloat((rowsWithTarget.reduce((s, row) => s + (row.completionPct ?? 0), 0) / rowsWithTarget.length).toFixed(1))
    : null

  const selStyle = {
    border: '1.5px solid var(--border-default)', borderRadius: '8px',
    padding: '0.3rem 0.6rem', fontSize: '0.8rem',
    backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)', cursor: 'pointer',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* ── 1. Financial summary (single clean card) ── */}
      <div style={{
        backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--border-accent)',
        borderRadius: '18px', overflow: 'hidden',
      }}>
        {/* header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '0.875rem 1.25rem', borderBottom: '1px solid var(--border-default)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Wallet size={14} color="var(--text-on-volt)" strokeWidth={2.2} />
            </div>
            <span style={{ fontWeight: 800, fontSize: '0.875rem', color: 'var(--text-primary)' }}>الملخص المالي</span>
          </div>
          <span style={{
            fontSize: '0.72rem', fontWeight: 700, padding: '3px 10px', borderRadius: '99px',
            backgroundColor: profitable ? 'rgba(42,135,84,0.12)' : 'var(--status-danger-bg)',
            color: profitable ? '#2A8754' : 'var(--status-danger-text)',
          }}>
            {profitable ? `ربح: ${r.netProfit.toLocaleString()} ج` : `خسارة: ${Math.abs(r.netProfit).toLocaleString()} ج`}
          </span>
        </div>

        {/* 3 cols: revenue | expenses | profit */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {[
            { label: 'الإيرادات', sub: `اشتراكات ${r.incomeFromSubscription.toLocaleString()} + جانبية ${r.otherRevenues.toLocaleString()}`, value: r.totalIncome, color: 'var(--accent-fg)', positive: true },
            { label: 'المصاريف',  sub: `بنود ${(r.expenses.total - r.expenses.salaries).toLocaleString()} + رواتب ${stats.totalSalaries.toLocaleString()}`, value: r.expenses.total, color: 'var(--status-danger-text)', positive: false },
            { label: 'صافي الربح', sub: `هامش ${r.totalIncome > 0 ? ((r.netProfit / r.totalIncome) * 100).toFixed(1) : 0}%`, value: r.netProfit, color: profitable ? '#2A8754' : 'var(--status-danger-text)', positive: profitable },
          ].map((col, i) => (
            <div key={i} style={{
              padding: '1rem 1.25rem',
              borderInlineEnd: i < 2 ? '1px solid var(--border-default)' : 'none',
            }}>
              <p style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{col.label}</p>
              <p style={{ fontSize: '1.4rem', fontWeight: 900, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: col.color }}>{col.value.toLocaleString()}<span style={{ fontSize: '0.72rem', marginInlineStart: '0.3rem', color: 'var(--text-muted)', fontWeight: 400 }}>ج</span></p>
              <p style={{ fontSize: '0.69rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>{col.sub}</p>
            </div>
          ))}
        </div>

        {/* gauge bar */}
        <div style={{ padding: '0 1.25rem 1rem' }}>
          <div style={{ display: 'flex', borderRadius: '99px', overflow: 'hidden', height: '10px', gap: '2px' }}>
            {(() => {
              const total  = r.totalIncome + r.expenses.total
              const incPct = total > 0 ? (r.totalIncome / total) * 100 : 50
              const expPct = 100 - incPct
              return (
                <>
                  <div style={{ width: `${incPct}%`, backgroundColor: 'var(--accent)', transition: 'width 0.5s ease', borderRadius: '99px 0 0 99px' }} />
                  <div style={{ width: `${expPct}%`, backgroundColor: 'var(--status-danger-text)', transition: 'width 0.5s ease', borderRadius: '0 99px 99px 0' }} />
                </>
              )
            })()}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.3rem' }}>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '99px', backgroundColor: 'var(--accent)', display: 'inline-block' }} /> إيرادات
            </span>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '99px', backgroundColor: 'var(--status-danger-text)', display: 'inline-block' }} /> مصاريف
            </span>
          </div>
        </div>
      </div>

      {/* ── 2. Visitors → Conversion → Retention funnel ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' }}>

        {/* Conversion funnel */}
        <InfographicCard title="مسار الزيارات والتحويل" icon={Eye}>
          <FunnelBar label="إجمالي الزيارات"   value={stats.visitors.total}     pct={100} color="var(--border-strong)" />
          <FunnelBar label="زيارات الإعلانات"  value={r.visitsFromAds}          pct={stats.visitors.total > 0 ? (r.visitsFromAds / stats.visitors.total) * 100 : 0} color="#C2BDAC" />
          <FunnelBar label="تحولوا لأعضاء"     value={stats.visitors.converted} pct={Math.min(convPct, 100)} color="var(--accent)" />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.625rem', paddingTop: '0.625rem', borderTop: '1px solid var(--border-default)' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>نسبة التحويل</span>
            <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--accent-fg)', fontVariantNumeric: 'tabular-nums' }}>{convPct.toFixed(1)}%</span>
          </div>
        </InfographicCard>

        {/* Retention ring */}
        <InfographicCard title="الاحتفاظ بالأعضاء" icon={RefreshCw}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <MiniRing pct={retPct} size={76} color="#2A8754" />
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '1.6rem', fontWeight: 900, color: '#2A8754', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{retPct.toFixed(1)}%</p>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                {r.customerRetention.renewedCount} من {r.customerRetention.previousMonthCount} جدّدوا
              </p>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                عملاء جدد: <strong style={{ color: 'var(--accent-fg)' }}>{r.customerAcquisition}</strong>
              </p>
            </div>
          </div>
        </InfographicCard>

        {/* Players & subs */}
        <InfographicCard title="الأعضاء والاشتراكات" icon={Users}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {[
              { label: 'إجمالي اللاعبين',   value: r.playersCount,            color: 'var(--accent-fg)'  },
              { label: 'اشتراكات الشهر',    value: stats.totalSubscriptions,   color: 'var(--accent-fg)'  },
              { label: 'رواتب الموظفين',     value: `${stats.totalSalaries.toLocaleString()} ج`, color: 'var(--text-secondary)' },
            ].map((row, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.4rem 0', borderBottom: i < 2 ? '1px solid var(--border-default)' : 'none' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{row.label}</span>
                <span style={{ fontSize: '0.9rem', fontWeight: 800, color: row.color, fontVariantNumeric: 'tabular-nums' }}>{row.value}</span>
              </div>
            ))}
          </div>
        </InfographicCard>
      </div>

      {/* ── 3. Live Goals Tracker (inline, no duplicate tab needed) ── */}
      <div style={{
        backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--border-accent)',
        borderRadius: '18px', overflow: 'hidden',
      }}>
        {/* header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem',
          padding: '0.875rem 1.25rem', borderBottom: '1px solid var(--border-default)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Target size={14} color="var(--text-on-volt)" strokeWidth={2.2} />
            </div>
            <span style={{ fontWeight: 800, fontSize: '0.875rem', color: 'var(--text-primary)' }}>متابعة الأهداف</span>
          </div>

          {/* timeframe + period selectors */}
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {(['monthly','quarterly','annual'] as Timeframe[]).map(tf => (
              <button key={tf} onClick={() => setTimeframe(tf)} style={{
                padding: '0.3rem 0.8rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 700,
                cursor: 'pointer', border: '1.5px solid',
                borderColor:     tf === timeframe ? 'var(--accent)' : 'var(--border-default)',
                backgroundColor: tf === timeframe ? 'var(--accent)' : 'transparent',
                color:           tf === timeframe ? 'var(--text-on-volt)' : 'var(--text-secondary)',
                transition: 'all 0.15s',
              }}>
                {tf === 'monthly' ? 'شهري' : tf === 'quarterly' ? '3 أشهر' : 'سنوي'}
              </button>
            ))}
            <select value={gYear} onChange={e => setGYear(Number(e.target.value))} style={selStyle}>
              {Array.from({ length: 5 }, (_, i) => gYear - 2 + i).map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            {timeframe === 'monthly' && (
              <select value={gMonth} onChange={e => setGMonth(Number(e.target.value))} style={selStyle}>
                {MONTHS_AR.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
              </select>
            )}
            {timeframe === 'quarterly' && (
              <select value={gQuarter} onChange={e => setGQuarter(Number(e.target.value))} style={selStyle}>
                {[['Q1',1],['Q2',2],['Q3',3],['Q4',4]].map(([lbl,q]) => (
                  <option key={q as number} value={q as number}>{lbl as string}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* body */}
        <div style={{ padding: '1rem 1.25rem' }}>
          {gLoading ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>جاري التحميل...</div>
          ) : rowsWithTarget.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>لم يتم تحديد أهداف لهذه الفترة</p>
              <a href="/goals" style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                backgroundColor: 'var(--accent)', color: 'var(--text-on-volt)',
                padding: '0.5rem 1.1rem', borderRadius: '10px', fontSize: '0.84rem', fontWeight: 700, textDecoration: 'none',
              }}>
                <Target size={13} /> تحديد الأهداف
              </a>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {/* overall summary row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem 1rem', borderRadius: '12px', backgroundColor: 'var(--bg-surface)', flexWrap: 'wrap' }}>
                <GoalRing pct={overallPct ?? 0} size={64} />
                <div style={{ flex: 1, minWidth: '160px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>إنجاز إجمالي</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{overallPct ?? 0}%</span>
                  </div>
                  <GoalBar pct={overallPct ?? 0} color="var(--accent)" />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.4rem', marginBottom: '0.2rem' }}>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>الوقت المنقضي</span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{timeElapsed}%</span>
                  </div>
                  <GoalBar pct={timeElapsed} color="var(--border-strong)" />
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{rowsWithTarget.length} مؤشر</div>
              </div>

              {/* per-goal rows — compact */}
              {rowsWithTarget.map(row => {
                const isPct  = row.def.unit === 'pct'
                const isCurr = row.def.unit === 'currency'
                const fmt    = (n: number) => isPct ? `${n.toFixed(1)}%` : isCurr ? `${n.toLocaleString()} ج` : n.toLocaleString()
                const exceeded = row.remaining < 0
                const cfg = GOAL_STATUS_CFG[row.status]
                const barColor = row.status === 'achieved' || row.status === 'in_progress' ? 'var(--accent)' : 'var(--status-danger-text)'
                return (
                  <div key={row.def.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '99px', backgroundColor: barColor, flexShrink: 0 }} />
                        <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.def.labelAr}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums' }}>
                          {fmt(row.actual)} / {fmt(row.target!)}
                        </span>
                        <span style={{
                          fontSize: '0.65rem', fontWeight: 700, padding: '1px 7px', borderRadius: '99px',
                          backgroundColor: cfg.bg, color: cfg.text, border: `1px solid ${cfg.border}`,
                        }}>{cfg.labelAr}</span>
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums', minWidth: '36px', textAlign: 'left' }}>
                          {row.completionPct !== null ? `${row.completionPct}%` : '—'}
                        </span>
                      </div>
                    </div>
                    <GoalBar pct={row.completionPct ?? 0} color={barColor} />
                    {exceeded && (
                      <p style={{ fontSize: '0.68rem', color: 'var(--status-success-text)', marginTop: '0.2rem' }}>
                        فائض {fmt(Math.abs(row.remaining))}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   TAB 2 — المالية
══════════════════════════════════════════════════════════════ */
function FinanceTab({ stats }: { stats: Stats }) {
  const { t } = useLocale()
  const r = stats.report
  const profitable = r.netProfit >= 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="grid-kpi">
        <StatCard title={t('kpi_total_income')}   value={`${r.totalIncome.toLocaleString()} ${t('currency')}`}    icon={Wallet}       color="yellow" subtitle={t('hint_subs_plus_side')} />
        <StatCard title={t('kpi_total_expenses')} value={`${r.expenses.total.toLocaleString()} ${t('currency')}`} icon={TrendingDown} color="red"    subtitle={t('hint_items_plus_sal')} />
        <StatCard title={t('kpi_net_profit')}     value={`${r.netProfit.toLocaleString()} ${t('currency')}`}
          icon={profitable ? TrendingUp : TrendingDown}
          color={profitable ? 'green' : 'red'}
          trend={profitable ? { label: t('profit'), positive: true } : { label: t('loss'), positive: false }} />
        <StatCard title={t('kpi_staff_salaries')} value={`${r.expenses.salaries.toLocaleString()} ${t('currency')}`} icon={Users} color="muted" />
      </div>

      <div className="grid-2col">
        {/* Ledger */}
        <PanelCard icon={Receipt} title="ملخص الحسابات">
          <LedgerGroup label="الإيرادات" />
          <LedgerRow label="إيرادات الاشتراكات"    value={`${r.incomeFromSubscription.toLocaleString()} ج`} type="income" note="الأساس" />
          {r.otherRevenues > 0 && <LedgerRow label="إيرادات جانبية / أخرى" value={`${r.otherRevenues.toLocaleString()} ج`} type="income" />}
          <LedgerRow label="إجمالي الدخل"          value={`${r.totalIncome.toLocaleString()} ج`}             type="income" bold />
          <Spacer />
          <LedgerGroup label="المصاريف" />
          {r.expenses.field     > 0 && <LedgerRow label="الملعب / الإيجار"    value={`${r.expenses.field.toLocaleString()} ج`}     type="expense" />}
          {r.expenses.tools     > 0 && <LedgerRow label="الأدوات والمعدات"    value={`${r.expenses.tools.toLocaleString()} ج`}     type="expense" />}
          {r.expenses.meetings  > 0 && <LedgerRow label="الاجتماعات والسفر"   value={`${r.expenses.meetings.toLocaleString()} ج`}  type="expense" />}
          {r.expenses.marketing > 0 && <LedgerRow label="التسويق والإعلانات" value={`${r.expenses.marketing.toLocaleString()} ج`} type="expense" />}
          {r.expenses.other     > 0 && <LedgerRow label="بنود أخرى"           value={`${r.expenses.other.toLocaleString()} ج`}     type="expense" />}
          {r.expenses.field === 0 && r.expenses.tools === 0 && r.expenses.meetings === 0 &&
           r.expenses.marketing === 0 && r.expenses.other === 0 &&
           stats.expensesBreakdown.map(e => (
             <LedgerRow key={e.id} label={e.name} value={`${e.calculatedAmount.toLocaleString()} ج`} type="expense" />
           ))}
          {r.expenses.salaries > 0 && <LedgerRow label="رواتب الموظفين" value={`${stats.totalSalaries.toLocaleString()} ج`} type="expense" />}
          {r.expenses.total === 0 && <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>لا توجد مصاريف مسجلة</p>}
          <LedgerRow label="إجمالي المصاريف" value={`${r.expenses.total.toLocaleString()} ج`} type="expense" bold />
          {/* Net profit strip */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            gap: '0.75rem', marginTop: '1rem', padding: '0.875rem 1rem', borderRadius: '12px',
            backgroundColor: profitable ? 'var(--accent)' : 'var(--accent-subtle)',
            border: profitable ? 'none' : '1.5px solid var(--accent-border)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {profitable ? <TrendingUp size={16} strokeWidth={2.5} color="var(--neon)" /> : <TrendingDown size={16} strokeWidth={2.5} color="var(--text-on-volt)" />}
              <span style={{ fontWeight: 800, fontSize: '0.875rem', color: 'var(--text-on-volt)' }}>صافي الربح</span>
            </div>
            <span style={{ fontWeight: 900, fontSize: '1.1rem', fontVariantNumeric: 'tabular-nums', color: profitable ? 'var(--neon)' : 'var(--text-on-volt)' }}>
              {r.netProfit.toLocaleString()} ج
            </span>
          </div>
        </PanelCard>

        {/* Staff Payroll - unified coaches + employees */}
        <PanelCard icon={Users} title="رواتب الموظفين"
          accessory={stats.totalSalaries > 0 ? <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-fg)', fontVariantNumeric: 'tabular-nums' }}>{stats.totalSalaries.toLocaleString()} ج</span> : undefined}
        >
          {stats.staffPayroll.length === 0 ? (
            <EmptyState icon={Users} label="لا توجد رواتب مسجلة هذا الشهر" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {stats.staffPayroll.map((s, idx) => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '0.75rem 1rem', borderRadius: '12px', backgroundColor: idx % 2 === 0 ? 'var(--bg-surface)' : 'var(--bg-surface-2)' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '10px', backgroundColor: 'var(--accent)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 900, color: 'var(--text-on-volt)' }}>
                    {s.name.charAt(0)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</p>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px', fontVariantNumeric: 'tabular-nums' }}>
                      {s.role} — أساسي {s.base.toLocaleString()} ج
                      {s.bonus > 0 && <span style={{ color: 'var(--accent-fg)', marginRight: '0.3rem' }}> + بونص {s.bonus.toLocaleString()} ج</span>}
                    </p>
                  </div>
                  <span style={{ fontWeight: 900, fontSize: '1rem', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{s.total.toLocaleString()} ج</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 1rem', borderRadius: '10px', backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', marginTop: '0.25rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>إجمالي الرواتب</span>
                <span style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--accent-fg)', fontVariantNumeric: 'tabular-nums' }}>{stats.totalSalaries.toLocaleString()} ج</span>
              </div>
            </div>
          )}
        </PanelCard>
      </div>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   TAB 3 — الفروع والأداء  (merged Branches + Report)
══════════════════════════════════════════════════════════════ */
function PerfTab({ stats }: { stats: Stats }) {
  const { t } = useLocale()
  const r = stats.report
  const totalActive = stats.branchStats.reduce((s, b) => s + b.activeSubscriptions, 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      {/* KPIs row */}
      <div className="grid-kpi">
        <StatCard title={t('kpi_active_subs')}     value={totalActive}                                            icon={Users}         color="blue"   />
        <StatCard title={t('kpi_total_players')}   value={r.playersCount}                                         icon={Users}         color="yellow" />
        <StatCard title={t('kpi_retention')}        value={`${r.customerRetention.percentage}%`}                  icon={RefreshCw}     color="green"  subtitle={`${r.customerRetention.renewedCount} / ${r.customerRetention.previousMonthCount}`} />
        <StatCard title={t('kpi_new_customers')}   value={r.customerAcquisition}                                  icon={UserPlus}      color="blue"   subtitle={`${r.acquisitionFromVisits.percentage.toFixed(1)}% تحويل`} />
      </div>

      <div className="grid-2col">
        {/* Branches ranking */}
        <PanelCard icon={Building2} title={t('sec_branch_detail')}>
          {stats.branchStats.length === 0 ? (
            <EmptyState icon={Building2} label={t('branches_no_data')} />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {stats.branchStats
                .slice()
                .sort((a, b) => b.activeSubscriptions - a.activeSubscriptions)
                .map((b, idx) => {
                  const pct   = totalActive > 0 ? (b.activeSubscriptions / totalActive) * 100 : 0
                  const isTop = idx === 0
                  return (
                    <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '0.875rem 1rem', borderRadius: '14px', backgroundColor: isTop ? 'var(--accent)' : 'var(--bg-surface)', border: isTop ? 'none' : '1px solid var(--border-default)' }}>
                      <div style={{ width: '30px', height: '30px', borderRadius: '8px', flexShrink: 0, backgroundColor: isTop ? 'rgba(255,255,255,0.15)' : 'var(--bg-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 900, color: isTop ? '#fff' : 'var(--text-muted)' }}>{idx + 1}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontWeight: 800, fontSize: '0.9rem', color: isTop ? '#fff' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: '0.3rem' }}>{b.name}</p>
                        <div style={{ backgroundColor: isTop ? 'rgba(255,255,255,0.2)' : 'var(--progress-track)', borderRadius: '99px', height: '5px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', borderRadius: '99px', backgroundColor: isTop ? 'var(--neon)' : 'var(--accent)', width: `${pct}%`, transition: 'width 0.5s ease' }} />
                        </div>
                      </div>
                      <div style={{ textAlign: 'left', flexShrink: 0 }}>
                        <p style={{ fontSize: '1.6rem', fontWeight: 900, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: isTop ? 'var(--neon)' : 'var(--text-primary)' }}>{b.activeSubscriptions}</p>
                        <p style={{ fontSize: '0.68rem', color: isTop ? 'rgba(255,255,255,0.55)' : 'var(--text-muted)', textAlign: 'left' }}>{pct.toFixed(0)}%</p>
                      </div>
                    </div>
                  )
                })}
            </div>
          )}
        </PanelCard>

        {/* Expense breakdown */}
        <ExpenseBreakdownPanel report={r} expensesBreakdown={stats.expensesBreakdown} />
      </div>

      {/* Visits & ads */}
      <Section label={t('report_visits_ads')}>
        <div className="grid-kpi">
          <StatCard title={t('report_visits')}       value={r.visits}                                              icon={Eye}       color="muted"  />
          <StatCard title={t('kpi_visits_from_ads')} value={r.visitsFromAds}                                       icon={Megaphone} color="yellow" />
          <StatCard title={t('kpi_conv_campaign')}   value={`${r.conversionFromCampaign.percentage}%`}             icon={BarChart2} color={r.conversionFromCampaign.percentage >= 20 ? 'green' : 'muted'} subtitle={`${r.conversionFromCampaign.campaignConversions} / ${r.conversionFromCampaign.campaignBase}`} />
          <StatCard title={t('kpi_other_exp')}       value={r.visits - r.visitsFromAds}                            icon={Eye}       color="muted"  />
        </div>
      </Section>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════
   Shared infographic helpers
══════════════════════════════════════════════════════════════ */
const GOAL_STATUS_CFG: Record<GoalStatus, { bg: string; text: string; border: string; labelAr: string }> = {
  achieved:    { bg: 'var(--status-success-bg)',  text: 'var(--status-success-text)', border: 'var(--accent-border)',  labelAr: 'محقق ✓'      },
  in_progress: { bg: 'var(--accent-subtle)',       text: 'var(--accent)',              border: 'var(--accent-border)',  labelAr: 'قيد التحقيق' },
  behind:      { bg: 'var(--status-danger-bg)',    text: 'var(--status-danger-text)',  border: 'var(--neon-border)',    labelAr: 'متأخر'        },
  no_target:   { bg: 'var(--bg-surface)',          text: 'var(--text-disabled)',       border: 'var(--border-default)', labelAr: 'غير محدد'    },
}

function GoalBar({ pct, color }: { pct: number; color: string }) {
  const p = Math.min(Math.max(pct, 0), 100)
  return (
    <div style={{ backgroundColor: 'var(--progress-track)', borderRadius: '99px', height: '7px', overflow: 'hidden' }}>
      <div style={{ height: '100%', borderRadius: '99px', backgroundColor: color, width: `${p}%`, transition: 'width 0.5s ease' }} />
    </div>
  )
}

function GoalRing({ pct, size = 64 }: { pct: number; size?: number }) {
  const radius = (size - 10) / 2
  const circ   = 2 * Math.PI * radius
  const p      = Math.min(Math.max(pct, 0), 100)
  const offset = circ - (p / 100) * circ
  const stroke = p >= 100 ? 'var(--accent)' : p >= 70 ? 'var(--accent)' : 'var(--status-danger-text)'
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }}>
      <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="var(--progress-track)" strokeWidth={7} />
      <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke={stroke}
        strokeWidth={7} strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.6s ease', transformOrigin: 'center', transform: 'rotate(-90deg)' }}
      />
      <text x={size/2} y={size/2 + 4} textAnchor="middle"
        style={{ fontSize: size > 60 ? '0.72rem' : '0.65rem', fontWeight: 800, fill: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>
        {p.toFixed(0)}%
      </text>
    </svg>
  )
}

function InfographicCard({ title, icon: Icon, children }: { title: string; icon: typeof Eye; children: React.ReactNode }) {
  return (
    <div style={{ backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--border-accent)', borderRadius: '16px', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.125rem', borderBottom: '1px solid var(--border-default)' }}>
        <Icon size={13} strokeWidth={2.2} color="var(--accent)" />
        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-primary)' }}>{title}</span>
      </div>
      <div style={{ padding: '1rem 1.125rem' }}>{children}</div>
    </div>
  )
}

function FunnelBar({ label, value, pct, color }: { label: string; value: number; pct: number; color: string }) {
  const p = Math.min(Math.max(pct, 0), 100)
  return (
    <div style={{ marginBottom: '0.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>
        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{value}</span>
      </div>
      <div style={{ backgroundColor: 'var(--progress-track)', borderRadius: '99px', height: '7px', overflow: 'hidden' }}>
        <div style={{ height: '100%', borderRadius: '99px', backgroundColor: color, width: `${p}%`, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  )
}

function MiniRing({ pct, size, color }: { pct: number; size: number; color: string }) {
  const r  = (size - 10) / 2
  const c  = 2 * Math.PI * r
  const p  = Math.min(Math.max(pct, 0), 100)
  const offset = c - (p / 100) * c
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ flexShrink: 0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--progress-track)" strokeWidth={8} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color}
        strokeWidth={8} strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.6s ease', transformOrigin: 'center', transform: 'rotate(-90deg)' }}
      />
    </svg>
  )
}

/* ══════════════════════════════════════════════════════════════
   Shared layout helpers
══════════════════════════════════════════════════════════════ */
function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ display: 'block', width: '3px', height: '14px', borderRadius: '99px', backgroundColor: 'var(--accent)', flexShrink: 0 }} />
        <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{label}</span>
      </div>
      {children}
    </div>
  )
}

function PanelCard({ icon: Icon, title, accessory, children }: { icon: typeof Building2; title: string; accessory?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--border-accent)', borderRadius: '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '1.125rem 1.375rem', borderBottom: '1px solid var(--border-default)', flexWrap: 'wrap', rowGap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', minWidth: 0 }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '9px', backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon size={15} strokeWidth={2.2} color="var(--text-on-volt)" />
          </div>
          <h3 style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>{title}</h3>
        </div>
        {accessory && <div>{accessory}</div>}
      </div>
      <div style={{ padding: '1.25rem 1.375rem', flex: 1 }}>{children}</div>
    </div>
  )
}

function LedgerGroup({ label }: { label: string }) {
  return <div style={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)', paddingBottom: '0.4rem' }}>{label}</div>
}

function LedgerRow({ label, value, type, note, bold }: { label: string; value: string; type: 'income' | 'expense'; note?: string; bold?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.45rem 0', borderBottom: '1px solid var(--border-default)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
        <span style={{ width: '6px', height: '6px', borderRadius: '99px', backgroundColor: 'var(--accent)', flexShrink: 0 }} />
        <span style={{ fontSize: bold ? '0.875rem' : '0.84rem', color: bold ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: bold ? 800 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
        {note && <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', backgroundColor: 'var(--bg-surface)', borderRadius: '4px', padding: '0.1rem 0.35rem', flexShrink: 0 }}>{note}</span>}
      </div>
      <span style={{ fontWeight: bold ? 900 : 700, fontSize: bold ? '0.9rem' : '0.84rem', fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)', flexShrink: 0 }}>
        {type === 'expense' ? '− ' : ''}{value}
      </span>
    </div>
  )
}

function Spacer() { return <div style={{ height: '1rem' }} /> }

function EmptyState({ icon: Icon, label, hint }: { icon: typeof Building2; label: string; hint?: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2rem 1rem', gap: '0.5rem', textAlign: 'center' }}>
      <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.25rem' }}>
        <Icon size={20} strokeWidth={1.5} color="var(--text-disabled)" />
      </div>
      <p style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>{label}</p>
      {hint && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{hint}</p>}
    </div>
  )
}

function ExpenseBreakdownPanel({ report: r, expensesBreakdown }: { report: MonthlyReport; expensesBreakdown: Stats['expensesBreakdown'] }) {
  const categoryRows = [
    { label: 'الملعب / الإيجار',   amount: r.expenses.field,     tag: 'field'     },
    { label: 'الأدوات والمعدات',   amount: r.expenses.tools,     tag: 'tools'     },
    { label: 'الاجتماعات والسفر',  amount: r.expenses.meetings,  tag: 'meetings'  },
    { label: 'التسويق والإعلانات', amount: r.expenses.marketing, tag: 'marketing' },
    { label: 'بنود أخرى',          amount: r.expenses.other,     tag: 'other'     },
  ].filter(x => x.amount > 0)
  const rawRows    = categoryRows.length === 0 ? expensesBreakdown.map(e => ({ label: e.name, amount: e.calculatedAmount, tag: 'raw' })) : []
  const salaryRow  = r.expenses.salaries > 0 ? [{ label: 'رواتب المدربين', amount: r.expenses.salaries, tag: 'salaries' }] : []
  const allRows    = [...categoryRows, ...rawRows, ...salaryRow]
  const grandTotal = r.expenses.total

  if (allRows.length === 0) {
    return (
      <div style={{ backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--border-accent)', borderRadius: '20px', padding: '1.5rem' }}>
        <EmptyState icon={BarChart2} label="لا توجد مصاريف مسجلة هذا الشهر" hint="أضف بنود المصاريف من صفحة المالية" />
      </div>
    )
  }
  return (
    <div style={{ backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--border-accent)', borderRadius: '20px', overflow: 'hidden' }}>
      <div style={{ padding: '1rem 1.375rem', borderBottom: '1px solid var(--border-default)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '9px', backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Receipt size={15} strokeWidth={2.2} color="var(--text-on-volt)" />
          </div>
          <h3 style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>توزيع المصروفات</h3>
        </div>
        <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--accent-fg)', fontVariantNumeric: 'tabular-nums' }}>{grandTotal.toLocaleString()} ج</span>
      </div>
      <div style={{ padding: '1rem 1.375rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
        {allRows.map((row, i) => {
          const pct      = grandTotal > 0 ? (row.amount / grandTotal) * 100 : 0
          const isSalary = row.tag === 'salaries'
          return (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '99px', flexShrink: 0, backgroundColor: isSalary ? 'var(--neon-text)' : 'var(--accent)' }} />
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.label}</span>
                </div>
                <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                  {row.amount.toLocaleString()} ج<span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 400, marginRight: '0.4rem' }}>{pct.toFixed(0)}%</span>
                </span>
              </div>
              <div style={{ backgroundColor: 'var(--progress-track)', borderRadius: '99px', height: '7px', overflow: 'hidden' }}>
                <div style={{ height: '100%', borderRadius: '99px', backgroundColor: isSalary ? 'var(--neon-text)' : 'var(--accent)', width: `${pct}%`, transition: 'width 0.55s ease' }} />
              </div>
            </div>
          )
        })}
        <div style={{ marginTop: '0.5rem', borderTop: '1.5px solid var(--border-default)', paddingTop: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <FormulaRow label="إجمالي الدخل"    value={`${r.totalIncome.toLocaleString()} ج`}  color="var(--accent)" />
          <FormulaRow label="− إجمالي المصاريف" value={`${grandTotal.toLocaleString()} ج`}    color="var(--text-muted)" />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', borderRadius: '10px', backgroundColor: r.netProfit >= 0 ? 'var(--accent)' : 'var(--accent-subtle)', border: r.netProfit >= 0 ? 'none' : '1.5px solid var(--accent-border)', marginTop: '0.25rem' }}>
            <span style={{ fontWeight: 800, fontSize: '0.875rem', color: 'var(--text-on-volt)' }}>= صافي الربح</span>
            <span style={{ fontWeight: 900, fontSize: '1.1rem', fontVariantNumeric: 'tabular-nums', color: r.netProfit >= 0 ? 'var(--neon)' : 'var(--text-on-volt)' }}>{r.netProfit.toLocaleString()} ج</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function FormulaRow({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.3rem 0' }}>
      <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>
      <span style={{ fontSize: '0.84rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color }}>{value}</span>
    </div>
  )
}

function TabSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="skeleton" style={{ height: '12px', width: '120px', borderRadius: '6px' }} />
      <div className="grid-kpi">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '120px', borderRadius: '18px' }} />
        ))}
      </div>
      <div className="grid-kpi">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '180px', borderRadius: '16px' }} />
        ))}
      </div>
    </div>
  )
}
