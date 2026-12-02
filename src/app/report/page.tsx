'use client'
import { useEffect, useState, useCallback } from 'react'
import {
  Banknote, ShoppingBag, Wallet, TrendingUp, TrendingDown,
  Users, Eye, UserCheck, RefreshCw, UserPlus, Megaphone,
  BarChart2, Receipt, Target,
} from 'lucide-react'
import StatCard from '@/components/StatCard'
import PageHeader from '@/components/PageHeader'
import ExportButtons from '@/components/ExportButtons'
import TargetsVsActual from '@/components/TargetsVsActual'
import TargetEditor from '@/components/TargetEditor'
import type { MonthlyReport } from '@/lib/reportMetrics'
import type { CsvSheet, PdfOptions } from '@/lib/export'
import { fmt } from '@/lib/export'
import { useLocale } from '@/lib/LocaleContext'
import { computeAchievements, type TargetMap } from '@/lib/targetMetrics'

interface StatsSlice {
  expensesBreakdown: { id: number; name: string; calculatedAmount: number }[]
  report: MonthlyReport
}

export default function ReportPage() {
  const { t, dir, monthName } = useLocale()
  const [month,   setMonth]   = useState(1)
  const [year,    setYear]    = useState(2025)
  const [data,    setData]    = useState<StatsSlice | null>(null)
  const [loading, setLoading] = useState(true)
  const [ready,   setReady]   = useState(false)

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
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [ready, month, year])

  const r = data?.report
  const monthLabel = `${monthName(month)} ${year}`

  // ââââ Monthly targets ââââ
  const [targets,       setTargets]       = useState<TargetMap>({})
  const [showEditor,    setShowEditor]    = useState(false)

  const loadTargets = useCallback(async () => {
    if (!ready) return
    try {
      const res = await fetch(`/api/monthly-targets?month=${month}&year=${year}`)
      if (res.ok) {
        const d = await res.json()
        setTargets(d.targets ?? {})
      }
    } catch {}
  }, [ready, month, year])

  useEffect(() => { loadTargets() }, [loadTargets])

  /* ââââ CSV builder ââââ */
  function buildCSV(): { sheets: CsvSheet[]; filename: string } {
    if (!r) return { sheets: [], filename: 'report' }

    const expRows = [
      ['Ø§ÙÙâ¦ÙØ¹Ø¨ / Ø§ÙØ¥ÙØ¬Ø§Ø±',    r.expenses.field],
      ['Ø§ÙØ£Ø¯ÙØ§Øª ÙØ§ÙÙâ¦Ø¹Ø¯Ø§Øª',    r.expenses.tools],
      ['Ø§ÙØ§Ø¬ØªÙâ¦Ø§Ø¹Ø§Øª ÙØ§ÙØ³ÙØ±',   r.expenses.meetings],
      ['Ø§ÙØªØ³ÙÙÙ ÙØ§ÙØ¥Ø¹ÙØ§ÙØ§Øª',  r.expenses.marketing],
      ['Ø¨ÙÙØ¯ Ø£Ø®Ø±Ù',           r.expenses.other],
      ['Ø±ÙØ§ØªØ¨ Ø§ÙÙâ¦Ø¯Ø±Ø¨ÙÙ',       r.expenses.salaries],
    ].filter(([, v]) => (v as number) > 0)

    const sheets: CsvSheet[] = [
      {
        name: 'Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª',
        headers: ['Ø§ÙØ¨ÙØ¯', 'Ø§ÙÙâ¦Ø¨ÙØº (Ø¬)'],
        rows: [
          ['Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª', fmt(r.incomeFromSubscription)],
          ['Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø¬Ø§ÙØ¨ÙØ© / Ø£Ø®Ø±Ù', fmt(r.otherRevenues)],
          ['Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ¯Ø®Ù', fmt(r.totalIncome)],
        ],
      },
      {
        name: 'Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª',
        headers: ['Ø§ÙØ¨ÙØ¯', 'Ø§ÙÙâ¦Ø¨ÙØº (Ø¬)', 'Ø§ÙÙØ³Ø¨Ø© %'],
        rows: [
          ...expRows.map(([label, amt]) => [
            label,
            fmt(amt as number),
            r.expenses.total > 0
              ? ((amt as number / r.expenses.total) * 100).toFixed(1) + '%'
              : '0%',
          ]),
          ['Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª', fmt(r.expenses.total), '100%'],
          ['ØµØ§ÙÙ Ø§ÙØ±Ø¨Ø­', fmt(r.netProfit), ''],
        ],
      },
      {
        name: 'Ø§ÙÙØ§Ø¹Ø¨ÙÙ ÙØ§ÙØ§Ø­ØªÙØ§Ø¸',
        headers: ['Ø§ÙÙâ¦Ø¤Ø´Ø±', 'Ø§ÙÙÙÙâ¦Ø©'],
        rows: [
          ['Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙØ§Ø¹Ø¨ÙÙ', r.playersCount],
          ['Ø¬Ø¯ÙâØ¯ÙØ§ Ø§ÙØ§Ø´ØªØ±Ø§Ù', r.customerRetention.renewedCount],
          ['ÙØ§ÙÙØ§ Ùâ¦Ø´ØªØ±ÙÙÙ Ø§ÙØ´ÙØ± Ø§ÙØ³Ø§Ø¨Ù', r.customerRetention.previousMonthCount],
          ['ÙØ³Ø¨Ø© Ø§ÙØ§Ø­ØªÙØ§Ø¸ %', r.customerRetention.percentage + '%'],
          ['Ø¹Ùâ¦ÙØ§Ø¡ Ø¬Ø¯Ø¯ Ùâ¦ÙØªØ³Ø¨ÙÙ', r.customerAcquisition],
          ['ÙØ³Ø¨Ø© Ø§ÙØªØ­ÙÙÙ Ùâ¦Ù Ø§ÙØ²ÙØ§Ø±Ø§Øª %', r.acquisitionFromVisits.percentage + '%'],
        ],
      },
      {
        name: 'Ø§ÙØ­Ùâ¦ÙØ§Øª ÙØ§ÙØ²ÙØ§Ø±Ø§Øª',
        headers: ['Ø§ÙÙâ¦Ø¤Ø´Ø±', 'Ø§ÙÙÙÙâ¦Ø©'],
        rows: [
          ['Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ²ÙØ§Ø±Ø§Øª', r.visits],
          ['Ø²ÙØ§Ø±Ø§Øª Ùâ¦Ù Ø¥Ø¹ÙØ§ÙØ§Øª / Ø­Ùâ¦ÙØ§Øª', r.visitsFromAds],
          ['Ø²ÙØ§Ø±Ø§Øª Ø£Ø®Ø±Ù', r.visits - r.visitsFromAds],
          ['ØªØ­ÙÙÙ Ø§ÙØ­Ùâ¦ÙØ§Øª %', r.conversionFromCampaign.percentage + '%'],
          ['ØªØ­ÙÙÙØ§ ÙÙØ§Ø´ØªØ±Ø§Ù Ùâ¦Ù Ø§ÙØ­Ùâ¦ÙØ§Øª', r.conversionFromCampaign.campaignConversions],
        ],
      },
    ]

    return { sheets, filename: `ØªÙØ±ÙØ±-${monthLabel}` }
  }

  /* ââââ PDF builder ââââ */
  function buildPDF(): PdfOptions {
    if (!r) return { title: t('report_title'), body: '' }

    const expRows = [
      ['Ø§ÙÙâ¦ÙØ¹Ø¨ / Ø§ÙØ¥ÙØ¬Ø§Ø±',   r.expenses.field],
      ['Ø§ÙØ£Ø¯ÙØ§Øª ÙØ§ÙÙâ¦Ø¹Ø¯Ø§Øª',   r.expenses.tools],
      ['Ø§ÙØ§Ø¬ØªÙâ¦Ø§Ø¹Ø§Øª ÙØ§ÙØ³ÙØ±',  r.expenses.meetings],
      ['Ø§ÙØªØ³ÙÙÙ ÙØ§ÙØ¥Ø¹ÙØ§ÙØ§Øª', r.expenses.marketing],
      ['Ø¨ÙÙØ¯ Ø£Ø®Ø±Ù',          r.expenses.other],
      ['Ø±ÙØ§ØªØ¨ Ø§ÙÙâ¦Ø¯Ø±Ø¨ÙÙ',      r.expenses.salaries],
    ].filter(([, v]) => (v as number) > 0)

    const pct = (v: number) =>
      r.expenses.total > 0 ? ((v / r.expenses.total) * 100).toFixed(0) + '%' : '0%'

    const profitClass = r.netProfit >= 0 ? 'profit-positive' : 'profit-negative'

    const body = `
      <!-- KPIs -->
      <div class="pdf-section">
        <div class="pdf-section-title">Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ´ÙØ±ÙØ©</div>
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª</div>
            <div class="kpi-value">${fmt(r.incomeFromSubscription)} Ø¬</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø¬Ø§ÙØ¨ÙØ©</div>
            <div class="kpi-value">${fmt(r.otherRevenues)} Ø¬</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ¯Ø®Ù</div>
            <div class="kpi-value">${fmt(r.totalIncome)} Ø¬</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">ØµØ§ÙÙ Ø§ÙØ±Ø¨Ø­</div>
            <div class="kpi-value ${profitClass}">${fmt(r.netProfit)} Ø¬</div>
          </div>
        </div>
      </div>

      <!-- Expenses table -->
      <div class="pdf-section">
        <div class="pdf-section-title">ØªÙØ§ØµÙÙ Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª</div>
        <table>
          <thead><tr>
            <th>Ø§ÙØ¨ÙØ¯</th><th>Ø§ÙÙâ¦Ø¨ÙØº (Ø¬)</th><th>Ø§ÙÙØ³Ø¨Ø©</th>
          </tr></thead>
          <tbody>
            ${expRows.map(([label, amt]) => `
              <tr>
                <td>${label}</td>
                <td class="amount">${fmt(amt as number)} Ø¬</td>
                <td>${pct(amt as number)}</td>
              </tr>`).join('')}
            <tr class="total-row">
              <td>Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª</td>
              <td>${fmt(r.expenses.total)} Ø¬</td>
              <td>100%</td>
            </tr>
          </tbody>
        </table>
        <div class="formula-box" style="margin-top:8pt">
          <span class="label">ØµØ§ÙÙ Ø§ÙØ±Ø¨Ø­ = Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ¯Ø®Ù ââ Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª</span>
          <span class="value ${profitClass}">${fmt(r.netProfit)} Ø¬</span>
        </div>
      </div>

      <!-- Retention & Acquisition -->
      <div class="pdf-section">
        <div class="pdf-section-title">Ø§ÙÙØ§Ø¹Ø¨ÙÙ ÙØ§ÙØ§Ø­ØªÙØ§Ø¸</div>
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙØ§Ø¹Ø¨ÙÙ</div>
            <div class="kpi-value">${r.playersCount}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Ø§ÙØ§Ø­ØªÙØ§Ø¸ Ø¨Ø§ÙØ£Ø¹Ø¶Ø§Ø¡</div>
            <div class="kpi-value">${r.customerRetention.percentage}%</div>
            <div class="kpi-sub">${r.customerRetention.renewedCount} Ùâ¦Ù ${r.customerRetention.previousMonthCount}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Ø¹Ùâ¦ÙØ§Ø¡ Ø¬Ø¯Ø¯ Ùâ¦ÙØªØ³Ø¨ÙÙ</div>
            <div class="kpi-value">${r.customerAcquisition}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">ÙØ³Ø¨Ø© Ø§ÙØªØ­ÙÙÙ</div>
            <div class="kpi-value">${r.acquisitionFromVisits.percentage}%</div>
            <div class="kpi-sub">${r.acquisitionFromVisits.acquiredFromVisits} Ùâ¦Ù ${r.acquisitionFromVisits.visits} Ø²ÙØ§Ø±Ø©</div>
          </div>
        </div>
      </div>

      <!-- Campaigns -->
      <div class="pdf-section">
        <div class="pdf-section-title">Ø§ÙØ­Ùâ¦ÙØ§Øª ÙØ§ÙØ¥Ø¹ÙØ§ÙØ§Øª</div>
        <table>
          <thead><tr><th>Ø§ÙÙâ¦Ø¤Ø´Ø±</th><th>Ø§ÙÙÙÙâ¦Ø©</th></tr></thead>
          <tbody>
            <tr><td>Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ²ÙØ§Ø±Ø§Øª</td><td>${r.visits}</td></tr>
            <tr><td>Ø²ÙØ§Ø±Ø§Øª Ùâ¦Ù Ø¥Ø¹ÙØ§ÙØ§Øª / Ø­Ùâ¦ÙØ§Øª</td><td>${r.visitsFromAds}</td></tr>
            <tr><td>Ø²ÙØ§Ø±Ø§Øª Ø£Ø®Ø±Ù (Ø¯Ø¹ÙØ© Ø¹Ø¶Ù / Ùâ¦Ø¨Ø§Ø´Ø±)</td><td>${r.visits - r.visitsFromAds}</td></tr>
            <tr><td>ÙØ³Ø¨Ø© ØªØ­ÙÙÙ Ø§ÙØ­Ùâ¦ÙØ§Øª</td><td>${r.conversionFromCampaign.percentage}%</td></tr>
            <tr><td>ØªØ­ÙÙÙØ§ ÙÙØ§Ø´ØªØ±Ø§Ù Ùâ¦Ù Ø§ÙØ­Ùâ¦ÙØ§Øª</td><td>${r.conversionFromCampaign.campaignConversions}</td></tr>
          </tbody>
        </table>
      </div>
    `

    return {
      title: t('report_title'),
      subtitle: monthLabel,
      body,
    }
  }

  return (
    <div className="animate-fade-in" dir={dir}
      style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

      <PageHeader
        title={t('report_title')}
        subtitle={r ? `${monthLabel} Â· ${t('report_subtitle')}` : monthLabel}
        month={month} year={year}
        onMonthChange={setMonth} onYearChange={setYear}
        actions={r ? <ExportButtons onCSV={buildCSV} onPDF={buildPDF} label={t('report_title')} /> : undefined}
      />

      {loading && <ReportSkeleton />}

      {!loading && !r && (
        <div style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          ØªØ¹Ø°Ø± ØªØ­Ùâ¦ÙÙ Ø§ÙØ¨ÙØ§ÙØ§Øª
        </div>
      )}

      {!loading && r && (
        <>
          {/* ââââ Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª ââââ */}
          <Section label="Ø§ÙØ¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ´ÙØ±ÙØ©">
            <div className="grid-kpi">
              <StatCard title="Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª"    value={`${r.incomeFromSubscription.toLocaleString()} Ø¬`} icon={Banknote}    color="blue"   />
              <StatCard title="Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø¬Ø§ÙØ¨ÙØ© / Ø£Ø®Ø±Ù" value={`${r.otherRevenues.toLocaleString()} Ø¬`}          icon={ShoppingBag} color="muted"  />
              <StatCard title="Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ¯Ø®Ù"           value={`${r.totalIncome.toLocaleString()} Ø¬`}             icon={Wallet}      color="yellow" subtitle="Ø§Ø´ØªØ±Ø§ÙØ§Øª + Ø¬Ø§ÙØ¨Ù" />
              <StatCard title="ØµØ§ÙÙ Ø§ÙØ±Ø¨Ø­"              value={`${r.netProfit.toLocaleString()} Ø¬`}
                icon={r.netProfit >= 0 ? TrendingUp : TrendingDown}
                color={r.netProfit >= 0 ? 'green' : 'red'}
                trend={r.netProfit >= 0 ? { label: 'Ø±Ø¨Ø­', positive: true } : { label: 'Ø®Ø³Ø§Ø±Ø©', positive: false }} />
            </div>
          </Section>

          {/* ââââ ØªÙØ²ÙØ¹ Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª ââââ */}
          <Section label="ØªÙØ§ØµÙÙ Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª Ø§ÙØ´ÙØ±ÙØ©">
            <ExpenseBreakdownCard report={r} expensesBreakdown={data.expensesBreakdown} />
          </Section>

          {/* ââââ Ø§ÙÙØ§Ø¹Ø¨ÙÙ ÙØ§ÙØ§Ø­ØªÙØ§Ø¸ ââââ */}
          <Section label="Ø§ÙÙØ§Ø¹Ø¨ÙÙ ÙØ§ÙØ§Ø­ØªÙØ§Ø¸">
            <div className="grid-kpi">
              <StatCard title="Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙØ§Ø¹Ø¨ÙÙ"   value={r.playersCount}                               icon={Users}      color="blue"   />
              <StatCard title="Ø§ÙØ§Ø­ØªÙØ§Ø¸ Ø¨Ø§ÙØ£Ø¹Ø¶Ø§Ø¡" value={`${r.customerRetention.percentage}%`}
                icon={RefreshCw} color="green"
                subtitle={`${r.customerRetention.renewedCount} Ø¬Ø¯ÙâØ¯ Ùâ¦Ù ${r.customerRetention.previousMonthCount}`} />
              <StatCard title="Ø¹Ùâ¦ÙØ§Ø¡ Ø¬Ø¯Ø¯ Ùâ¦ÙØªØ³Ø¨ÙÙ" value={r.customerAcquisition}                        icon={UserPlus}   color="blue"   subtitle="ØªØ­ÙÙÙØ§ ÙØ§Ø´ØªØ±Ø§ÙØ§Øª" />
              <StatCard title="ÙØ³Ø¨Ø© Ø§ÙØªØ­ÙÙÙ"       value={`${r.acquisitionFromVisits.percentage}%`}
                icon={UserCheck}
                color={r.acquisitionFromVisits.percentage >= 30 ? 'green' : 'muted'}
                subtitle={`${r.acquisitionFromVisits.acquiredFromVisits} Ùâ¦Ù ${r.acquisitionFromVisits.visits} Ø²ÙØ§Ø±Ø©`} />
            </div>
          </Section>

          {/* ââââ Campaigns & ads ââââ */}
          <Section label={t('report_visits_ads')}>
            <div className="grid-kpi">
              <StatCard title={t('report_visits')}        value={r.visits}                                    icon={Eye}       color="muted"  />
              <StatCard title={t('kpi_visits_from_ads')}  value={r.visitsFromAds}                             icon={Megaphone} color="yellow" />
              <StatCard title={t('kpi_conv_campaign')}    value={`${r.conversionFromCampaign.percentage}%`}
                icon={BarChart2}
                color={r.conversionFromCampaign.percentage >= 20 ? 'green' : 'muted'}
                subtitle={`${r.conversionFromCampaign.campaignConversions} / ${r.conversionFromCampaign.campaignBase}`} />
              <StatCard title={t('kpi_other_exp')} value={r.visits - r.visitsFromAds} icon={Eye} color="muted" />
            </div>
          </Section>

          {/* ââââ Targets vs. Actual ââââ */}
          <Section label={t('target_vs_actual_title')}>
            {/* Edit targets toggle */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
              <button
                onClick={() => setShowEditor(e => !e)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                  padding: '0.45rem 0.875rem', borderRadius: '8px',
                  border: '1.5px solid var(--border-strong)',
                  backgroundColor: showEditor ? 'var(--accent-subtle)' : 'var(--bg-surface)',
                  color: showEditor ? 'var(--accent)' : 'var(--text-secondary)',
                  fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <Target size={14} strokeWidth={2.2} />
                {t('target_edit_btn')}
              </button>
            </div>

            {/* Editor panel */}
            {showEditor && (
              <div style={{
                backgroundColor: 'var(--bg-card)', borderRadius: '14px',
                border: '1px solid var(--border-default)', padding: '1.25rem 1.375rem',
                marginBottom: '1rem',
              }}>
                <h4 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem' }}>
                  {t('target_set_title')} ââ {monthLabel}
                </h4>
                <TargetEditor
                  month={month} year={year}
                  onSaved={loadTargets}
                />
              </div>
            )}

            {/* Comparison chart + table */}
            <TargetsVsActual
              rows={computeAchievements(r, targets)}
              currency={t('currency')}
            />
          </Section>
        </>
      )}
    </div>
  )
}

/* ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
   Expense Breakdown Card
ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
function ExpenseBreakdownCard({
  report: r,
  expensesBreakdown,
}: {
  report: MonthlyReport
  expensesBreakdown: StatsSlice['expensesBreakdown']
}) {
  type ExpRow = { label: string; amount: number; isSalary?: boolean }

  const categoryRows: ExpRow[] = [
    { label: 'Ø§ÙÙâ¦ÙØ¹Ø¨ / Ø§ÙØ¥ÙØ¬Ø§Ø±',    amount: r.expenses.field     },
    { label: 'Ø§ÙØ£Ø¯ÙØ§Øª ÙØ§ÙÙâ¦Ø¹Ø¯Ø§Øª',    amount: r.expenses.tools     },
    { label: 'Ø§ÙØ§Ø¬ØªÙâ¦Ø§Ø¹Ø§Øª ÙØ§ÙØ³ÙØ±',   amount: r.expenses.meetings  },
    { label: 'Ø§ÙØªØ³ÙÙÙ ÙØ§ÙØ¥Ø¹ÙØ§ÙØ§Øª',  amount: r.expenses.marketing },
    { label: 'Ø¨ÙÙØ¯ Ø£Ø®Ø±Ù',           amount: r.expenses.other     },
  ].filter(x => x.amount > 0)

  const rawRows: ExpRow[] = categoryRows.length === 0
    ? expensesBreakdown.map(e => ({ label: e.name, amount: e.calculatedAmount }))
    : []

  const salaryRow: ExpRow[] =
    r.expenses.salaries > 0
      ? [{ label: 'Ø±ÙØ§ØªØ¨ Ø§ÙÙâ¦Ø¯Ø±Ø¨ÙÙ', amount: r.expenses.salaries, isSalary: true }]
      : []

  const allRows = [...categoryRows, ...rawRows, ...salaryRow]
  const grandTotal = r.expenses.total

  if (allRows.length === 0) {
    return (
      <div style={{
        padding: '2rem', borderRadius: '16px', textAlign: 'center',
        backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-default)',
        color: 'var(--text-muted)', fontSize: '0.84rem',
      }}>
        ÙØ§ ØªÙØ¬Ø¯ Ùâ¦ØµØ§Ø±ÙÙ Ùâ¦Ø³Ø¬ÙØ© ÙØ°Ø§ Ø§ÙØ´ÙØ± ââ Ø£Ø¶Ù Ø¨ÙÙØ¯Ø§Ù Ùâ¦Ù ØµÙØ­Ø© Ø§ÙÙâ¦Ø§ÙÙØ©
      </div>
    )
  }

  return (
    <div style={{
      backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--border-accent)',
      borderRadius: '20px', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '1rem 1.375rem', borderBottom: '1px solid var(--border-default)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '0.5rem',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '9px', backgroundColor: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Receipt size={15} strokeWidth={2.2} color="var(--text-on-volt)" />
          </div>
          <h3 style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary)' }}>ØªÙØ²ÙØ¹ Ø§ÙÙâ¦ØµØ±ÙÙØ§Øª</h3>
        </div>
        <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
          {grandTotal.toLocaleString()} Ø¬ Ø¥Ø¬Ùâ¦Ø§ÙÙ
        </span>
      </div>

      {/* Body */}
      <div style={{ padding: '1.125rem 1.375rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>

        {/* Progress bars */}
        {allRows.map((row, i) => {
          const pct = grandTotal > 0 ? (row.amount / grandTotal) * 100 : 0
          return (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '99px', flexShrink: 0, backgroundColor: row.isSalary ? 'var(--neon-text)' : 'var(--accent)' }} />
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
                <div style={{ height: '100%', borderRadius: '99px', backgroundColor: row.isSalary ? 'var(--neon-text)' : 'var(--accent)', width: `${pct}%`, transition: 'width 0.55s ease' }} />
              </div>
            </div>
          )
        })}

        {/* Formula */}
        <div style={{ marginTop: '0.5rem', borderTop: '1.5px solid var(--border-default)', paddingTop: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <FormulaRow label="Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ¯Ø®Ù"      value={`${r.totalIncome.toLocaleString()} Ø¬`}  color="var(--accent)" />
          <FormulaRow label="ââ Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ" value={`${grandTotal.toLocaleString()} Ø¬`}      color="var(--text-muted)" />
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '0.75rem 1rem', borderRadius: '10px', marginTop: '0.25rem',
            backgroundColor: r.netProfit >= 0 ? 'var(--accent)' : 'var(--accent-subtle)',
            border: r.netProfit >= 0 ? 'none' : '1.5px solid var(--accent-border)',
          }}>
            <span style={{ fontWeight: 800, fontSize: '0.875rem', color: 'var(--text-on-volt)' }}>= ØµØ§ÙÙ Ø§ÙØ±Ø¨Ø­</span>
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

/* ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
   Section + Skeleton
ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ */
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

function ReportSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="skeleton" style={{ height: '12px', width: '120px', borderRadius: '6px' }} />
          <div className="grid-kpi">
            {Array.from({ length: 4 }).map((_, j) => (
              <div key={j} className="skeleton" style={{ height: '110px', borderRadius: '18px' }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
