﻿/**
 * targetMetrics.ts
 * â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
 * Pure calculation layer for Monthly Targets vs. Actual comparison.
 *
 * Metric classification:
 *   "income"   � higher actual is better  (revenue, players, visits…)
 *   "expense"  � lower actual is better   (expenses)
 *
 * Achievement formula (same for both types):
 *   achievementPct = target === 0 ? null : (actual / target) * 100
 *
 * Status for INCOME metrics:
 *   ≥ 100%  â’ "above"   (متجاوز / Exceeded)
 *   90 �99%  â’ "on"      (محقق / On Target)
 *   < 90%   â’ "below"   (أقل / Below)
 *
 * Status for EXPENSE metrics (lower = better):
 *   ≤ 100%  â’ "above"   (ضمن الميزانية / Within Budget)
 *   101 �110% â’ "on"     (قريب / Near Budget)
 *   > 110%  â’ "below"   (تجاوز / Over Budget)
 */

import type { MonthlyReport } from './reportMetrics'

// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
// Metric registry  � every metric that can have a target
// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
export type MetricKind = 'income' | 'expense'

export interface MetricDef {
  key: string           // matches MonthlyReport field paths
  labelAr: string
  labelEn: string
  kind: MetricKind
  /** if true, the value is a percentage (0 �100) already */
  isPct?: boolean
  group: 'income' | 'expense' | 'players' | 'visits'
}

export const METRIC_DEFS: MetricDef[] = [
  // â”â” Income â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”ï¿½ï¿½ï¿½â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  { key: 'totalIncome',           labelAr: 'إجمالي الدخل',          labelEn: 'Total Income',          kind: 'income',  group: 'income'  },
  { key: 'incomeFromSubscription',labelAr: 'دخل الاشتراكات',         labelEn: 'Subscription Income',   kind: 'income',  group: 'income'  },
  { key: 'otherRevenues',         labelAr: 'إيرادات جانبية',         labelEn: 'Side Income',           kind: 'income',  group: 'income'  },
  { key: 'netProfit',             labelAr: 'صافي الربح',             labelEn: 'Net Profit',            kind: 'income',  group: 'income'  },

  // â”â” Expenses â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  { key: 'expenses.total',        labelAr: 'إجمالي المصاريف',        labelEn: 'Total Expenses',        kind: 'expense', group: 'expense' },
  { key: 'expenses.field',        labelAr: 'المنشأة / الإيجار',      labelEn: 'Venue / Rent',          kind: 'expense', group: 'expense' },
  { key: 'expenses.salaries',     labelAr: 'رواتب المدربين',          labelEn: 'Coach Salaries',        kind: 'expense', group: 'expense' },
  { key: 'expenses.tools',        labelAr: 'الأدوات والمعدات',       labelEn: 'Tools & Equipment',     kind: 'expense', group: 'expense' },
  { key: 'expenses.meetings',     labelAr: 'الاجتماعات والسفر',      labelEn: 'Meetings & Travel',     kind: 'expense', group: 'expense' },
  { key: 'expenses.marketing',    labelAr: 'التسويق والإعلانات',     labelEn: 'Marketing & Ads',       kind: 'expense', group: 'expense' },

  // â”â” Players â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  { key: 'playersCount',          labelAr: 'عدد اللاعبين',           labelEn: 'Player Count',          kind: 'income',  group: 'players' },
  { key: 'customerAcquisition',   labelAr: 'عملاء جدد مكتسبون',      labelEn: 'New Customers',         kind: 'income',  group: 'players' },

  // â”â” Visits & Retention â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  { key: 'visits',                labelAr: 'إجمالي الزيارات',        labelEn: 'Total Visits',          kind: 'income',  group: 'visits'  },
  { key: 'visitsFromAds',         labelAr: 'زيارات من إعلانات',      labelEn: 'Visits from Ads',       kind: 'income',  group: 'visits'  },
  { key: 'customerRetention',     labelAr: 'الاحتفاظ بالأعضاء %',   labelEn: 'Member Retention %',    kind: 'income',  group: 'visits',  isPct: true },
  { key: 'acquisitionFromVisits', labelAr: 'نسبة التحويل %',         labelEn: 'Visit Conversion %',    kind: 'income',  group: 'visits',  isPct: true },
]

/** All target keys as a set for fast lookups */
export const ALL_METRIC_KEYS = new Set(METRIC_DEFS.map(d => d.key))

// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
// Raw target map (what the API returns / UI stores)
// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
export type TargetMap = Record<string, number>  // metricKey â’ target value

// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
// Output row
// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
export type AchievementStatus = 'above' | 'on' | 'below' | 'no_target'

export interface AchievementRow {
  def: MetricDef
  actual: number
  target: number | null    // null = not set
  variance: number | null  // actual â’ target
  achievementPct: number | null  // (actual / target) * 100, null if no target
  status: AchievementStatus
}

// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
// Extract an actual value from MonthlyReport by metric key
// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
function extractActual(report: MonthlyReport, key: string): number {
  if (key === 'expenses.total')     return report.expenses.total
  if (key === 'expenses.field')     return report.expenses.field
  if (key === 'expenses.salaries')  return report.expenses.salaries
  if (key === 'expenses.tools')     return report.expenses.tools
  if (key === 'expenses.meetings')  return report.expenses.meetings
  if (key === 'expenses.marketing') return report.expenses.marketing
  if (key === 'customerRetention')  return report.customerRetention.percentage
  if (key === 'acquisitionFromVisits') return report.acquisitionFromVisits.percentage

  // Top-level number fields
  const v = (report as unknown as Record<string, unknown>)[key]
  return typeof v === 'number' ? v : 0
}

// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
// Status helpers
// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
function incomeStatus(pct: number): AchievementStatus {
  if (pct >= 100) return 'above'
  if (pct >= 90)  return 'on'
  return 'below'
}

function expenseStatus(pct: number): AchievementStatus {
  if (pct <= 100) return 'above'   // spent within / under budget = good
  if (pct <= 110) return 'on'
  return 'below'                   // overspent
}

// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
// Main calculation
// â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
export function computeAchievements(
  report: MonthlyReport,
  targets: TargetMap,
): AchievementRow[] {
  return METRIC_DEFS.map(def => {
    const actual = extractActual(report, def.key)
    const rawTarget = targets[def.key]
    const target = rawTarget !== undefined && rawTarget > 0 ? rawTarget : null

    if (target === null) {
      return { def, actual, target: null, variance: null, achievementPct: null, status: 'no_target' as AchievementStatus }
    }

    const achievementPct = parseFloat(((actual / target) * 100).toFixed(1))
    const variance = parseFloat((actual - target).toFixed(2))
    const status: AchievementStatus =
      def.kind === 'expense'
        ? expenseStatus(achievementPct)
        : incomeStatus(achievementPct)

    return { def, actual, target, variance, achievementPct, status }
  })
}

/** Filter rows that have a target set */
export function rowsWithTarget(rows: AchievementRow[]): AchievementRow[] {
  return rows.filter(r => r.target !== null)
}

/** Group rows by MetricDef.group */
export function groupAchievements(
  rows: AchievementRow[],
): Record<string, AchievementRow[]> {
  const result: Record<string, AchievementRow[]> = {}
  for (const row of rows) {
    const g = row.def.group
    if (!result[g]) result[g] = []
    result[g].push(row)
  }
  return result
}

/** Empty target map  � all zeros */
export function emptyTargetMap(): TargetMap {
  return Object.fromEntries(METRIC_DEFS.map(d => [d.key, 0]))
}
