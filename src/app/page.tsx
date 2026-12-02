'use client'
import { useEffect, useState } from 'react'
import {
  Users, ClipboardList, Banknote, TrendingUp, TrendingDown,
  ShoppingBag, Eye, Building2, Target,
  ArrowUpRight, ArrowDownRight, Wallet, UserCheck,
  RefreshCw, Megaphone, UserPlus, BarChart2, PieChart,
  Receipt,
} from 'lucide-react'
import StatCard from '@/components/StatCard'
import PageHeader from '@/components/PageHeader'
import type { MonthlyReport } from '@/lib/reportMetrics'
import { useLocale } from '@/lib/LocaleContext'

/* ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
   Types
ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
interface Stats {
  month: number; year: number
  branchStats: { id: number; name: string; year: string | null; activeSubscriptions: number }[]
  totalPlayers: number
  subscriptionIncome: number; totalSubscriptions: number
  sideIncomeTotal: number; totalIncome: number
  expensesBreakdown: { id: number; name: string; calculatedAmount: number }[]
  totalExpenses: number
  salaries: { id: number; coach: { name: string }; baseSalary: number; bonusAmount: number; totalPaid: number }[]
  totalSalaries: number; netProfit: number
  visitors: { total: number; converted: number; conversionRate: string }
  goals: { branchId: number; branchName: string; target: number; achieved: number; gap: number; pct: string }[]
  report: MonthlyReport
}

type DashTab = 'overview' | 'report' | 'finance' | 'branches'

/* ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
   Dashboard root
ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
export default function Dashboard() {
  const { t, dir, monthName } = useLocale()
  const [month,   setMonth]   = useState(1)
  const [year,    setYear]    = useState(2025)
  const [stats,   setStats]   = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab,     setTab]     = useState<DashTab>('overview')
  const [ready,   setReady]   = useState(false)

  const TAB_CONFIG: { key: DashTab; labelKey: string; icon: typeof BarChart2 }[] = [
    { key: 'overview', labelKey: 'dash_tab_overview', icon: BarChart2 },
    { key: 'report',   labelKey: 'dash_tab_report',   icon: PieChart  },
    { key: 'finance',  labelKey: 'dash_tab_finance',  icon: Banknote  },
    { key: 'branches', labelKey: 'dash_tab_branches', icon: Building2 },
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
    <div className="animate-fade-in" dir={dir}
      style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

      <PageHeader
        title={t('dash_title')}
        subtitle={`${monthName(month)} ${year} Â· ${t('dash_subtitle')}`}
        month={month} year={year}
        onMonthChange={setMonth} onYearChange={setYear}
      />

      {/* ââââ Tab strip ââââ */}
      <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <div style={{
          display: 'inline-flex', gap: '4px', padding: '4px',
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: '14px', minWidth: 'max-content',
        }}>
          {TAB_CONFIG.map(({ key, labelKey, icon: Icon }) => {
            const active = tab === key
            return (
              <button key={key} onClick={() => setTab(key)} style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.5rem 1rem', borderRadius: '10px',
                fontSize: '0.84rem', fontWeight: 700,
                border: 'none', cursor: 'pointer', minHeight: '40px',
                backgroundColor: active ? 'var(--accent)' : 'transparent',
                color: active ? 'var(--text-on-volt)' : 'var(--text-secondary)',
                transition: 'background-color 0.15s, color 0.15s',
                whiteSpace: 'nowrap', fontFamily: 'inherit',
              }}>
                <Icon size={13} strokeWidth={2.5} />
                {t(labelKey as Parameters<typeof t>[0])}
              </button>
            )
          })}
        </div>
      </div>

      {/* ââââ Content ââââ */}
      {loading ? (
        <TabSkeleton />
      ) : !stats ? (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {t('error_load')}
        </div>
      ) : (
        <>
          {tab === 'overview' && <OverviewTab  stats={stats} />}
          {tab === 'report'   && <ReportTab    stats={stats} />}
          {tab === 'finance'  && <FinanceTab   stats={stats} />}
          {tab === 'branches' && <BranchesTab  stats={stats} />}
        </>
      )}
    </div>
  )
}

function OverviewTab({ stats }: { stats: Stats }) {
  const { t } = useLocale()
  const r = stats.report
  const totalAllExpenses = r.expenses.total

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <Section label={t('sec_income')}>
        <div className="grid-kpi">
          <StatCard title={t('kpi_sub_income')}     value={`${r.incomeFromSubscription.toLocaleString()} ${t('currency')}`} icon={Banknote}   color="blue" />
          <StatCard title={t('kpi_other_income')}   value={`${r.otherRevenues.toLocaleString()} ${t('currency')}`}          icon={ShoppingBag} color="muted" subtitle={t('hint_products_other')} />
          <StatCard title={t('kpi_total_income')}   value={`${r.totalIncome.toLocaleString()} ${t('currency')}`}             icon={Wallet}      color="yellow" subtitle={t('hint_subs_plus_side')} />
          <StatCard title={t('kpi_net_profit')}     value={`${r.netProfit.toLocaleString()} ${t('currency')}`}
            icon={r.netProfit >= 0 ? TrendingUp : TrendingDown}
            color={r.netProfit >= 0 ? 'green' : 'red'}
            trend={r.netProfit >= 0 ? { label: t('profit'), positive: true } : { label: t('loss'), positive: false }} />
        </div>
      </Section>
      <Section label={t('sec_expenses')}>
        <div className="grid-kpi">
          <StatCard title={t('kpi_total_expenses')}  value={`${totalAllExpenses.toLocaleString()} ${t('currency')}`} icon={TrendingDown}  color="red"   subtitle={t('hint_items_plus_sal')} />
          <StatCard title={t('kpi_coach_salaries')}  value={`${r.expenses.salaries.toLocaleString()} ${t('currency')}`} icon={Users}       color="muted" />
          <StatCard title={t('kpi_total_players')}   value={r.playersCount}                                            icon={Users}         color="blue"  />
          <StatCard title={t('kpi_month_subs')}      value={stats.totalSubscriptions}                                  icon={ClipboardList} color="muted" />
        </div>
      </Section>
      <Section label={t('sec_visits')}>
        <div className="grid-kpi">
          <StatCard title={t('kpi_total_visitors')} value={stats.visitors.total}                   icon={Eye}      color="muted" subtitle={`${t('percentage')} ${stats.visitors.conversionRate}%`} />
          <StatCard title={t('kpi_converted')}      value={stats.visitors.converted}               icon={UserCheck} color="green" subtitle={`${t('hint_from_x_visits').replace('%s', String(stats.visitors.total))}`} />
          <StatCard title={t('kpi_retention')}      value={`${r.customerRetention.percentage}%`}  icon={RefreshCw} color="green" subtitle={`${r.customerRetention.renewedCount} / ${r.customerRetention.previousMonthCount}`} />
          <StatCard title={t('kpi_new_customers')}  value={r.customerAcquisition}                  icon={UserPlus}  color="blue"  subtitle={`${r.acquisitionFromVisits.percentage}%`} />
        </div>
      </Section>
      <Section label={t('sec_goals')}>
        <GoalsGrid goals={stats.goals} />
      </Section>
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   TAB 2 ââ Ø§ÙØªÙØ±ÙØ±
ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
function ReportTab({ stats }: { stats: Stats }) {
  const { t } = useLocale()
  const r = stats.report
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <Section label={t('sec_income')}>
        <div className="grid-kpi">
          <StatCard title={t('kpi_sub_income')}   value={`${r.incomeFromSubscription.toLocaleString()} ${t('currency')}`} icon={Banknote}    color="blue"   />
          <StatCard title={t('kpi_other_income')} value={`${r.otherRevenues.toLocaleString()} ${t('currency')}`}           icon={ShoppingBag} color="muted"  />
          <StatCard title={t('kpi_total_income')} value={`${r.totalIncome.toLocaleString()} ${t('currency')}`}              icon={Wallet}      color="yellow" subtitle={t('hint_subs_plus_side')} />
          <StatCard title={t('kpi_net_profit')}   value={`${r.netProfit.toLocaleString()} ${t('currency')}`}
            icon={r.netProfit >= 0 ? TrendingUp : TrendingDown}
            color={r.netProfit >= 0 ? 'green' : 'red'}
            trend={r.netProfit >= 0 ? { label: t('profit'), positive: true } : { label: t('loss'), positive: false }} />
        </div>
      </Section>
      <Section label={t('sec_report_full')}>
        <ExpenseBreakdownPanel report={r} expensesBreakdown={stats.expensesBreakdown} />
      </Section>
      <Section label={t('report_retention')}>
        <div className="grid-kpi">
          <StatCard title={t('kpi_total_players')}  value={r.playersCount}                             icon={Users}     color="blue"  />
          <StatCard title={t('kpi_retention')}       value={`${r.customerRetention.percentage}%`}      icon={RefreshCw} color="green" subtitle={`${r.customerRetention.renewedCount} / ${r.customerRetention.previousMonthCount}`} />
          <StatCard title={t('kpi_new_customers')}   value={r.customerAcquisition}                     icon={UserPlus}  color="blue"  />
          <StatCard title={t('kpi_visits_from_ads')} value={`${r.acquisitionFromVisits.percentage}%`}  icon={UserCheck} color={r.acquisitionFromVisits.percentage >= 30 ? 'green' : 'muted'} subtitle={`${r.acquisitionFromVisits.acquiredFromVisits} / ${r.acquisitionFromVisits.visits}`} />
        </div>
      </Section>
      <Section label={t('report_visits_ads')}>
        <div className="grid-kpi">
          <StatCard title={t('report_visits')}        value={r.visits}                                 icon={Eye}       color="muted"  />
          <StatCard title={t('kpi_visits_from_ads')}  value={r.visitsFromAds}                          icon={Megaphone} color="yellow" />
          <StatCard title={t('kpi_conv_campaign')}    value={`${r.conversionFromCampaign.percentage}%`} icon={BarChart2} color={r.conversionFromCampaign.percentage >= 20 ? 'green' : 'muted'} subtitle={`${r.conversionFromCampaign.campaignConversions} / ${r.conversionFromCampaign.campaignBase}`} />
          <StatCard title={t('kpi_other_exp')}        value={r.visits - r.visitsFromAds}               icon={Eye}       color="muted"  />
        </div>
      </Section>
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   TAB 3 ââ Ø§ÙÙâ¦Ø§ÙÙØ©
ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
function FinanceTab({ stats }: { stats: Stats }) {
  const { t } = useLocale()
  const r = stats.report
  const profitable = r.netProfit >= 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      <div className="grid-kpi">
        <StatCard title={t('kpi_total_income')}    value={`${r.totalIncome.toLocaleString()} ${t('currency')}`}    icon={Wallet}       color="yellow" subtitle={t('hint_subs_plus_side')} />
        <StatCard title={t('kpi_total_expenses')}  value={`${r.expenses.total.toLocaleString()} ${t('currency')}`} icon={TrendingDown} color="red"    subtitle={t('hint_items_plus_sal')} />
        <StatCard title={t('kpi_net_profit')}      value={`${r.netProfit.toLocaleString()} ${t('currency')}`}
          icon={profitable ? TrendingUp : TrendingDown}
          color={profitable ? 'green' : 'red'}
          trend={profitable ? { label: t('profit'), positive: true } : { label: t('loss'), positive: false }} />
        <StatCard title={t('kpi_coach_salaries')}  value={`${r.expenses.salaries.toLocaleString()} ${t('currency')}`} icon={Users} color="muted" />
      </div>

      <div className="grid-2col">

        {/* ââââ Ledger ÙØ§Ùâ¦Ù ââââ */}
        <PanelCard icon={Receipt} title="Ùâ¦ÙØ®Øµ Ø§ÙØ­Ø³Ø§Ø¨Ø§Øª">

          {/* Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª */}
          <LedgerGroup label="Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª" />
          <LedgerRow
            label="Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª"
            value={`${r.incomeFromSubscription.toLocaleString()} Ø¬`}
            type="income" note="Ø§ÙØ£Ø³Ø§Ø³"
          />
          {r.otherRevenues > 0 && (
            <LedgerRow
              label="Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø¬Ø§ÙØ¨ÙØ© / Ø£Ø®Ø±Ù"
              value={`${r.otherRevenues.toLocaleString()} Ø¬`}
              type="income"
            />
          )}
          <LedgerRow
            label="Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ¯Ø®Ù"
            value={`${r.totalIncome.toLocaleString()} Ø¬`}
            type="income" bold
          />

          <Spacer />

          {/* Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª ââ Ø§ÙØ¨ÙÙØ¯ Ùâ¦Ù Ø§ÙØ¯Ø§ØªØ§Ø¨ÙØ² */}
          <LedgerGroup label="Ø§ÙÙâ¦ØµØ§Ø±ÙÙ" />

          {/* Ø§ÙÙâ¦ÙØ¹Ø¨ / Ø§ÙØ¥ÙØ¬Ø§Ø± */}
          {r.expenses.field > 0 && (
            <LedgerRow label="Ø§ÙÙâ¦ÙØ¹Ø¨ / Ø§ÙØ¥ÙØ¬Ø§Ø±" value={`${r.expenses.field.toLocaleString()} Ø¬`}     type="expense" />
          )}
          {/* Ø§ÙØ£Ø¯ÙØ§Øª */}
          {r.expenses.tools > 0 && (
            <LedgerRow label="Ø§ÙØ£Ø¯ÙØ§Øª ÙØ§ÙÙâ¦Ø¹Ø¯Ø§Øª" value={`${r.expenses.tools.toLocaleString()} Ø¬`}     type="expense" />
          )}
          {/* Ø§ÙØ§Ø¬ØªÙâ¦Ø§Ø¹Ø§Øª */}
          {r.expenses.meetings > 0 && (
            <LedgerRow label="Ø§ÙØ§Ø¬ØªÙâ¦Ø§Ø¹Ø§Øª ÙØ§ÙØ³ÙØ±" value={`${r.expenses.meetings.toLocaleString()} Ø¬`} type="expense" />
          )}
          {/* Ø§ÙØªØ³ÙÙÙ */}
          {r.expenses.marketing > 0 && (
            <LedgerRow label="Ø§ÙØªØ³ÙÙÙ ÙØ§ÙØ¥Ø¹ÙØ§ÙØ§Øª" value={`${r.expenses.marketing.toLocaleString()} Ø¬`} type="expense" />
          )}
          {/* Ø¨ÙÙØ¯ Ø£Ø®Ø±Ù */}
          {r.expenses.other > 0 && (
            <LedgerRow label="Ø¨ÙÙØ¯ Ø£Ø®Ø±Ù" value={`${r.expenses.other.toLocaleString()} Ø¬`}             type="expense" />
          )}
          {/* Ø¥Ù Ùâ¦Ø§ ÙØ§ÙØ´ ÙÙ Ø£Ù Ø¨ÙØ¯ Ùâ¦ØµÙÙâÙØ Ø§Ø¹Ø±Ø¶ Ø§ÙØ¨ÙÙØ¯ Ø§ÙØ®Ø§Ùâ¦ */}
          {r.expenses.field === 0 && r.expenses.tools === 0 && r.expenses.meetings === 0 &&
           r.expenses.marketing === 0 && r.expenses.other === 0 &&
           stats.expensesBreakdown.length > 0 &&
            stats.expensesBreakdown.map(e => (
              <LedgerRow
                key={e.id} label={e.name}
                value={`${e.calculatedAmount.toLocaleString()} Ø¬`}
                type="expense"
              />
            ))
          }
          {/* Ø§ÙØ±ÙØ§ØªØ¨ Ø¯Ø§ÙÙâ¦Ø§Ù Ùâ¦Ù CoachSalary */}
          {r.expenses.salaries > 0 && (
            <LedgerRow label="Ø±ÙØ§ØªØ¨ Ø§ÙÙâ¦Ø¯Ø±Ø¨ÙÙ" value={`${r.expenses.salaries.toLocaleString()} Ø¬`}     type="expense" />
          )}

          {r.expenses.total === 0 && (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>ÙØ§ ØªÙØ¬Ø¯ Ùâ¦ØµØ§Ø±ÙÙ Ùâ¦Ø³Ø¬ÙØ©</p>
          )}

          {/* Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ */}
          <LedgerRow
            label="Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ"
            value={`${r.expenses.total.toLocaleString()} Ø¬`}
            type="expense" bold
          />

          {/* ØµØ§ÙÙ Ø§ÙØ±Ø¨Ø­ */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            gap: '0.75rem', marginTop: '1rem', padding: '0.875rem 1rem',
            borderRadius: '12px',
            backgroundColor: profitable ? 'var(--accent)' : 'var(--accent-subtle)',
            border: profitable ? 'none' : '1.5px solid var(--accent-border)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {profitable
                ? <TrendingUp  size={16} strokeWidth={2.5} color="var(--neon)" />
                : <TrendingDown size={16} strokeWidth={2.5} color="var(--text-on-volt)" />}
              <span style={{ fontWeight: 800, fontSize: '0.875rem', color: 'var(--text-on-volt)' }}>ØµØ§ÙÙ Ø§ÙØ±Ø¨Ø­</span>
            </div>
            <span style={{
              fontWeight: 900, fontSize: '1.1rem', fontVariantNumeric: 'tabular-nums',
              color: profitable ? 'var(--neon)' : 'var(--text-on-volt)',
            }}>
              {r.netProfit.toLocaleString()} Ø¬
            </span>
          </div>
        </PanelCard>

        {/* ââââ Ø§ÙØ±ÙØ§ØªØ¨ ââââ */}
        <PanelCard icon={Users} title="Ùâ¦Ø±ØªØ¨Ø§Øª Ø§ÙÙâ¦Ø¯Ø±Ø¨ÙÙ"
          accessory={r.expenses.salaries > 0
            ? <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                {r.expenses.salaries.toLocaleString()} Ø¬
              </span>
            : undefined}
        >
          {stats.salaries.length === 0 ? (
            <EmptyState icon={Users} label="ÙØ§ ØªÙØ¬Ø¯ Ùâ¦Ø±ØªØ¨Ø§Øª ÙØ°Ø§ Ø§ÙØ´ÙØ±" hint="Ø§Ø°ÙØ¨ ÙØµÙØ­Ø© Ø§ÙÙâ¦Ø¯Ø±Ø¨ÙÙ ÙØµØ±Ù Ø§ÙÙâ¦Ø±ØªØ¨Ø§Øª" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {stats.salaries.map((s, idx) => (
                <div key={s.id} style={{
                  display: 'flex', alignItems: 'center', gap: '0.875rem',
                  padding: '0.875rem 1rem', borderRadius: '12px',
                  backgroundColor: idx % 2 === 0 ? 'var(--bg-surface)' : 'var(--bg-surface-2)',
                }}>
                  <div style={{
                    width: '34px', height: '34px', borderRadius: '10px',
                    backgroundColor: 'var(--accent)', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 900, color: 'var(--text-on-volt)',
                  }}>
                    {s.coach.name.charAt(0)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.coach.name}
                    </p>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '1px', fontVariantNumeric: 'tabular-nums' }}>
                      Ø£Ø³Ø§Ø³Ù {s.baseSalary.toLocaleString()} Ø¬
                      {s.bonusAmount > 0 && (
                        <span style={{ color: 'var(--accent)', marginRight: '0.3rem' }}>
                          + Ø¨ÙÙØµ {s.bonusAmount.toLocaleString()} Ø¬
                        </span>
                      )}
                    </p>
                  </div>
                  <span style={{ fontWeight: 900, fontSize: '1rem', color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                    {s.totalPaid.toLocaleString()} Ø¬
                  </span>
                </div>
              ))}
              {/* Total */}
              <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '0.6rem 1rem', borderRadius: '10px',
                backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                marginTop: '0.25rem',
              }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ±ÙØ§ØªØ¨</span>
                <span style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                  {r.expenses.salaries.toLocaleString()} Ø¬
                </span>
              </div>
            </div>
          )}
        </PanelCard>

      </div>
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   TAB 4 ââ Ø§ÙÙØ±ÙØ¹
ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
function BranchesTab({ stats }: { stats: Stats }) {
  const { t } = useLocale()
  const totalActive = stats.branchStats.reduce((s, b) => s + b.activeSubscriptions, 0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="grid-kpi">
        <StatCard title={t('kpi_active_subs')}   value={totalActive}               icon={Users}         color="blue"   />
        <StatCard title={t('branches_title')}     value={stats.branchStats.length}  icon={Building2}     color="muted"  />
        <StatCard title={t('kpi_month_subs')}     value={stats.totalSubscriptions}  icon={ClipboardList} color="muted"  />
        <StatCard title={t('kpi_total_players')}  value={stats.totalPlayers}        icon={Users}         color="yellow" />
      </div>
      <Section label={t('sec_branch_detail')}>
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
                  <div key={b.id} style={{
                    display: 'flex', alignItems: 'center', gap: '0.875rem',
                    padding: '0.875rem 1rem', borderRadius: '14px',
                    backgroundColor: isTop ? 'var(--accent)' : 'var(--bg-surface)',
                    border: isTop ? 'none' : '1px solid var(--border-default)',
                  }}>
                    <div style={{
                      width: '30px', height: '30px', borderRadius: '8px', flexShrink: 0,
                      backgroundColor: isTop ? 'rgba(255,255,255,0.15)' : 'var(--bg-surface-2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.75rem', fontWeight: 900,
                      color: isTop ? '#fff' : 'var(--text-muted)',
                    }}>{idx + 1}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 800, fontSize: '0.9rem', color: isTop ? '#fff' : 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: '0.3rem' }}>
                        {b.name}
                      </p>
                      <div style={{ backgroundColor: isTop ? 'rgba(255,255,255,0.2)' : 'var(--progress-track)', borderRadius: '99px', height: '5px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: '99px', backgroundColor: isTop ? 'var(--neon)' : 'var(--accent)', width: `${pct}%`, transition: 'width 0.5s ease' }} />
                      </div>
                    </div>
                    <div style={{ textAlign: 'left', flexShrink: 0 }}>
                      <p style={{ fontSize: '1.6rem', fontWeight: 900, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: isTop ? 'var(--neon)' : 'var(--text-primary)' }}>
                        {b.activeSubscriptions}
                      </p>
                      <p style={{ fontSize: '0.68rem', color: isTop ? 'rgba(255,255,255,0.55)' : 'var(--text-muted)', textAlign: 'left' }}>{pct.toFixed(0)}%</p>
                    </div>
                  </div>
                )
              })}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '0.625rem 1rem', borderRadius: '10px',
              backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
            }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{t('kpi_active_subs')}</span>
              <span style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums' }}>{totalActive}</span>
            </div>
          </div>
        )}
      </Section>

      <Section label={t('sec_goals')}>
        <GoalsGrid goals={stats.goals} />
      </Section>
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   Expense Breakdown Panel ââ ØªØ§Ø¨ Ø§ÙØªÙØ±ÙØ±
   ÙØ¹Ø±Ø¶ Ø§ÙØ¨ÙÙØ¯ Ø§ÙÙØ§Ùâ¦ÙØ© Ø¨ØºØ¶ Ø§ÙÙØ¸Ø± Ø¹Ù Ø§ÙØªØµÙÙÙ
ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
function ExpenseBreakdownPanel({
  report: r,
  expensesBreakdown,
}: {
  report: MonthlyReport
  expensesBreakdown: Stats['expensesBreakdown']
}) {
  /* ÙØ¨ÙÙ Ø¬Ø¯ÙÙ Ø§ÙØµÙÙÙ: Ø§ÙØ¨ÙÙØ¯ Ø§ÙÙâ¦ØµÙÙâÙØ© (Ùâ¦Ù reportMetrics) + Ø§ÙØ±ÙØ§ØªØ¨ */
  const categoryRows: { label: string; amount: number; tag?: string }[] = [
    { label: 'Ø§ÙÙâ¦ÙØ¹Ø¨ / Ø§ÙØ¥ÙØ¬Ø§Ø±',    amount: r.expenses.field,     tag: 'field'     },
    { label: 'Ø§ÙØ£Ø¯ÙØ§Øª ÙØ§ÙÙâ¦Ø¹Ø¯Ø§Øª',    amount: r.expenses.tools,     tag: 'tools'     },
    { label: 'Ø§ÙØ§Ø¬ØªÙâ¦Ø§Ø¹Ø§Øª ÙØ§ÙØ³ÙØ±',   amount: r.expenses.meetings,  tag: 'meetings'  },
    { label: 'Ø§ÙØªØ³ÙÙÙ ÙØ§ÙØ¥Ø¹ÙØ§ÙØ§Øª',  amount: r.expenses.marketing, tag: 'marketing' },
    { label: 'Ø¨ÙÙØ¯ Ø£Ø®Ø±Ù',           amount: r.expenses.other,     tag: 'other'     },
  ].filter(x => x.amount > 0)

  /* ÙÙ Ùâ¦Ø§ ÙØ§ÙØ´ ÙÙ Ø¨ÙÙØ¯ Ùâ¦ØµÙÙâÙØ© Ø®Ø§ÙØµØ ÙØ¹Ø±Ø¶ Ø§ÙØ¨ÙÙØ¯ Ø§ÙØ®Ø§Ùâ¦ Ùâ¦Ù Ø§ÙØ¯Ø§ØªØ§Ø¨ÙØ² */
  const rawRows = categoryRows.length === 0
    ? expensesBreakdown.map(e => ({ label: e.name, amount: e.calculatedAmount, tag: 'raw' }))
    : []

  /* Ø§ÙØ±ÙØ§ØªØ¨ Ø¯Ø§ÙÙâ¦Ø§Ù ØµÙ Ùâ¦Ø³ØªÙÙ */
  const salaryRow = r.expenses.salaries > 0
    ? [{ label: 'Ø±ÙØ§ØªØ¨ Ø§ÙÙâ¦Ø¯Ø±Ø¨ÙÙ', amount: r.expenses.salaries, tag: 'salaries' }]
    : []

  const allRows = [...categoryRows, ...rawRows, ...salaryRow]
  const grandTotal = r.expenses.total /* = totalIncome - netProfit */

  if (allRows.length === 0) {
    return (
      <div style={{
        backgroundColor: 'var(--bg-surface)', borderRadius: '14px',
        padding: '1.5rem', border: '1px solid var(--border-default)',
      }}>
        <EmptyState icon={BarChart2} label="ÙØ§ ØªÙØ¬Ø¯ Ùâ¦ØµØ§Ø±ÙÙ Ùâ¦Ø³Ø¬ÙØ© ÙØ°Ø§ Ø§ÙØ´ÙØ±"
          hint="Ø£Ø¶Ù Ø¨ÙÙØ¯ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ Ùâ¦Ù ØµÙØ­Ø© Ø§ÙÙâ¦Ø§ÙÙØ©" />
      </div>
    )
  }

  return (
    <div style={{
      backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--border-accent)',
      borderRadius: '20px', overflow: 'hidden',
    }}>
      {/* ââââ Header ââââ */}
      <div style={{
        padding: '1rem 1.375rem', borderBottom: '1px solid var(--border-default)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '9px', backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Receipt size={15} strokeWidth={2.2} color="var(--text-on-volt)" />
          </div>
          <h3 style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>ØªÙØ²ÙØ¹ Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª</h3>
        </div>
        <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
          {grandTotal.toLocaleString()} Ø¬ Ø¥Ø¬Ùâ¦Ø§ÙÙ
        </span>
      </div>

      {/* ââââ Rows ââââ */}
      <div style={{ padding: '1rem 1.375rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
        {allRows.map((row, i) => {
          const pct = grandTotal > 0 ? (row.amount / grandTotal) * 100 : 0
          const isSalary = row.tag === 'salaries'
          return (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                  <span style={{
                    width: '7px', height: '7px', borderRadius: '99px', flexShrink: 0,
                    backgroundColor: isSalary ? 'var(--neon-text)' : 'var(--accent)',
                  }} />
                  <span style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {row.label}
                  </span>
                </div>
                <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-primary)', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                  {row.amount.toLocaleString()} Ø¬
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 400, marginRight: '0.4rem' }}>
                    {pct.toFixed(0)}%
                  </span>
                </span>
              </div>
              <div style={{ backgroundColor: 'var(--progress-track)', borderRadius: '99px', height: '7px', overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: '99px',
                  backgroundColor: isSalary ? 'var(--neon-text)' : 'var(--accent)',
                  width: `${pct}%`, transition: 'width 0.55s ease',
                }} />
              </div>
            </div>
          )
        })}

        {/* ââââ Formula strip ââââ */}
        <div style={{
          marginTop: '0.5rem', borderTop: '1.5px solid var(--border-default)', paddingTop: '0.875rem',
          display: 'flex', flexDirection: 'column', gap: '0.4rem',
        }}>
          <FormulaRow
            label="Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ¯Ø®Ù"
            value={`${r.totalIncome.toLocaleString()} Ø¬`}
            color="var(--accent)"
          />
          <FormulaRow
            label="ââ Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ"
            value={`${grandTotal.toLocaleString()} Ø¬`}
            color="var(--text-muted)"
          />
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '0.75rem 1rem', borderRadius: '10px',
            backgroundColor: r.netProfit >= 0 ? 'var(--accent)' : 'var(--accent-subtle)',
            border: r.netProfit >= 0 ? 'none' : '1.5px solid var(--accent-border)',
            marginTop: '0.25rem',
          }}>
            <span style={{ fontWeight: 800, fontSize: '0.875rem', color: 'var(--text-on-volt)' }}>
              = ØµØ§ÙÙ Ø§ÙØ±Ø¨Ø­
            </span>
            <span style={{ fontWeight: 900, fontSize: '1.1rem', fontVariantNumeric: 'tabular-nums', color: r.netProfit >= 0 ? 'var(--neon)' : 'var(--text-on-volt)' }}>
              {r.netProfit.toLocaleString()} Ø¬
            </span>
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

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   Shared: Goals Grid
ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
function GoalsGrid({ goals }: { goals: Stats['goals'] }) {
  if (goals.length === 0) {
    return <EmptyState icon={Target} label="ÙÙâ¦ ÙØªÙâ¦ ØªØ¹ÙÙÙ Ø£ÙØ¯Ø§Ù Ø¨Ø¹Ø¯" hint="Ø£Ø¶Ù ÙØ¯ÙØ§Ù Ùâ¦Ù ØµÙØ­Ø© Ø§ÙÙâ¦Ø§ÙÙØ©" />
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
      {goals.map(g => {
        const pct  = Math.min(parseFloat(g.pct), 100)
        const done = pct >= 100
        const warn = pct < 30
        const barColor = done ? 'var(--neon)' : pct >= 60 ? 'var(--accent)' : 'var(--color-beam-fade)'
        return (
          <div key={g.branchId} style={{
            backgroundColor: 'var(--bg-surface)', borderRadius: '14px', padding: '1rem 1.125rem',
            border: done ? '1.5px solid var(--neon-border)' : '1.5px solid var(--border-default)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', gap: '0.5rem', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {g.branchName}
                </p>
                {!done && (
                  <p style={{ fontSize: '0.72rem', color: warn ? 'var(--status-danger-text)' : 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                    {warn ? <ArrowDownRight size={11} strokeWidth={2.5} /> : <ArrowUpRight size={11} strokeWidth={2.5} />}
                    {g.gap > 0 ? `ÙØ§ÙØµ ${g.gap} Ùâ¦Ø´ØªØ±Ù` : 'Ø§ÙÙØ¯Ù Ùâ¦Ø­ÙÙ'}
                  </p>
                )}
              </div>
              <span style={{
                padding: '0.2rem 0.6rem', borderRadius: '99px', fontSize: '0.72rem', fontWeight: 800,
                fontVariantNumeric: 'tabular-nums', flexShrink: 0,
                backgroundColor: done ? 'var(--neon-subtle)' : 'var(--accent-subtle)',
                color: done ? 'var(--neon-text)' : 'var(--text-primary)',
                border: done ? '1px solid var(--neon-border)' : '1px solid var(--accent-border)',
              }}>
                {done ? 'ââ ' : ''}{g.pct}%
              </span>
            </div>
            <div style={{ backgroundColor: 'var(--progress-track)', borderRadius: '99px', height: '8px', overflow: 'hidden', marginBottom: '0.5rem' }}>
              <div style={{ height: '100%', borderRadius: '99px', backgroundColor: barColor, width: `${pct}%`, transition: 'width 0.6s cubic-bezier(0.4,0,0.2,1)' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Ø§ÙØ­Ø§ÙÙ</span>
              <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: '0.78rem', fontWeight: 700 }}>
                <span style={{ color: done ? 'var(--neon-text)' : 'var(--accent)', fontSize: '0.95rem', fontWeight: 900 }}>{g.achieved}</span>
                <span style={{ color: 'var(--text-disabled)', margin: '0 0.2rem' }}>/</span>
                <span style={{ color: 'var(--text-secondary)' }}>{g.target}</span>
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢
   Primitives
ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ââ¢ */
function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ display: 'block', width: '3px', height: '14px', borderRadius: '99px', backgroundColor: 'var(--accent)', flexShrink: 0 }} />
        <span style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
          {label}
        </span>
      </div>
      {children}
    </div>
  )
}

function PanelCard({ icon: Icon, title, accessory, children }: {
  icon: typeof Building2
  title: string
  accessory?: React.ReactNode
  children: React.ReactNode
}) {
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
  return (
    <div style={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'var(--text-muted)', paddingBottom: '0.4rem' }}>
      {label}
    </div>
  )
}

function LedgerRow({ label, value, type, note, bold }: {
  label: string; value: string; type: 'income' | 'expense'; note?: string; bold?: boolean
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.45rem 0', borderBottom: '1px solid var(--border-default)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
        <span style={{ width: '6px', height: '6px', borderRadius: '99px', backgroundColor: 'var(--accent)', flexShrink: 0 }} />
        <span style={{ fontSize: bold ? '0.875rem' : '0.84rem', color: bold ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: bold ? 800 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
        {note && <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', backgroundColor: 'var(--bg-surface)', borderRadius: '4px', padding: '0.1rem 0.35rem', flexShrink: 0 }}>{note}</span>}
      </div>
      <span style={{ fontWeight: bold ? 900 : 700, fontSize: bold ? '0.9rem' : '0.84rem', fontVariantNumeric: 'tabular-nums', color: 'var(--text-primary)', flexShrink: 0 }}>
        {type === 'expense' ? 'ââ ' : ''}{value}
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
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: '120px', borderRadius: '18px' }} />
        ))}
      </div>
    </div>
  )
}
