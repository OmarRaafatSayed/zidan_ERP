/**
 * targetMetrics.ts
 * ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
 * Pure calculation layer for Monthly Targets vs. Actual comparison.
 *
 * Metric classification:
 *   "income"  ââ higher actual is better  (revenue, players, visitsâ¦)
 *   "expense" ââ lower actual is better   (expenses)
 *
 * Achievement formula (same for both types):
 *   achievementPct = target === 0 ? null : (actual / target) * 100
 *
 * Status for INCOME metrics:
 *   â¥ 100%  ââ "above"   (Ùâ¦ØªØ¬Ø§ÙØ² / Exceeded)
 *   90ââ99%  ââ "on"      (Ùâ¦Ø­ÙÙ / On Target)
 *   < 90%   ââ "below"   (Ø£ÙÙ / Below)
 *
 * Status for EXPENSE metrics (lower = better):
 *   â¤ 100%  ââ "above"   (Ø¶Ùâ¦Ù Ø§ÙÙâ¦ÙØ²Ø§ÙÙØ© / Within Budget)
 *   101ââ110% ââ "on"     (ÙØ±ÙØ¨ / Near Budget)
 *   > 110%  ââ "below"   (ØªØ¬Ø§ÙØ² / Over Budget)
 */

import type { MonthlyReport } from './reportMetrics'

// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
// Metric registry ââ every metric that can have a target
// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
export type MetricKind = 'income' | 'expense'

export interface MetricDef {
  key: string           // matches MonthlyReport field paths
  labelAr: string
  labelEn: string
  kind: MetricKind
  /** if true, the value is a percentage (0ââ100) already */
  isPct?: boolean
  group: 'income' | 'expense' | 'players' | 'visits'
}

export const METRIC_DEFS: MetricDef[] = [
  // ââââ Income ââââââââââââââââââââââââââââââââââââââââââââââï¿½ï¿½ï¿½ââââââââââââââââââââââââââââââââââââââââââââââââââââ
  { key: 'totalIncome',           labelAr: 'Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ¯Ø®Ù',          labelEn: 'Total Income',          kind: 'income',  group: 'income'  },
  { key: 'incomeFromSubscription',labelAr: 'Ø¯Ø®Ù Ø§ÙØ§Ø´ØªØ±Ø§ÙØ§Øª',         labelEn: 'Subscription Income',   kind: 'income',  group: 'income'  },
  { key: 'otherRevenues',         labelAr: 'Ø¥ÙØ±Ø§Ø¯Ø§Øª Ø¬Ø§ÙØ¨ÙØ©',         labelEn: 'Side Income',           kind: 'income',  group: 'income'  },
  { key: 'netProfit',             labelAr: 'ØµØ§ÙÙ Ø§ÙØ±Ø¨Ø­',             labelEn: 'Net Profit',            kind: 'income',  group: 'income'  },

  // ââââ Expenses ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  { key: 'expenses.total',        labelAr: 'Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙÙâ¦ØµØ§Ø±ÙÙ',        labelEn: 'Total Expenses',        kind: 'expense', group: 'expense' },
  { key: 'expenses.field',        labelAr: 'Ø§ÙÙâ¦ÙØ´Ø£Ø© / Ø§ÙØ¥ÙØ¬Ø§Ø±',      labelEn: 'Venue / Rent',          kind: 'expense', group: 'expense' },
  { key: 'expenses.salaries',     labelAr: 'Ø±ÙØ§ØªØ¨ Ø§ÙÙâ¦Ø¯Ø±Ø¨ÙÙ',          labelEn: 'Coach Salaries',        kind: 'expense', group: 'expense' },
  { key: 'expenses.tools',        labelAr: 'Ø§ÙØ£Ø¯ÙØ§Øª ÙØ§ÙÙâ¦Ø¹Ø¯Ø§Øª',       labelEn: 'Tools & Equipment',     kind: 'expense', group: 'expense' },
  { key: 'expenses.meetings',     labelAr: 'Ø§ÙØ§Ø¬ØªÙâ¦Ø§Ø¹Ø§Øª ÙØ§ÙØ³ÙØ±',      labelEn: 'Meetings & Travel',     kind: 'expense', group: 'expense' },
  { key: 'expenses.marketing',    labelAr: 'Ø§ÙØªØ³ÙÙÙ ÙØ§ÙØ¥Ø¹ÙØ§ÙØ§Øª',     labelEn: 'Marketing & Ads',       kind: 'expense', group: 'expense' },

  // ââââ Players ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  { key: 'playersCount',          labelAr: 'Ø¹Ø¯Ø¯ Ø§ÙÙØ§Ø¹Ø¨ÙÙ',           labelEn: 'Player Count',          kind: 'income',  group: 'players' },
  { key: 'customerAcquisition',   labelAr: 'Ø¹Ùâ¦ÙØ§Ø¡ Ø¬Ø¯Ø¯ Ùâ¦ÙØªØ³Ø¨ÙÙ',      labelEn: 'New Customers',         kind: 'income',  group: 'players' },

  // ââââ Visits & Retention ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  { key: 'visits',                labelAr: 'Ø¥Ø¬Ùâ¦Ø§ÙÙ Ø§ÙØ²ÙØ§Ø±Ø§Øª',        labelEn: 'Total Visits',          kind: 'income',  group: 'visits'  },
  { key: 'visitsFromAds',         labelAr: 'Ø²ÙØ§Ø±Ø§Øª Ùâ¦Ù Ø¥Ø¹ÙØ§ÙØ§Øª',      labelEn: 'Visits from Ads',       kind: 'income',  group: 'visits'  },
  { key: 'customerRetention',     labelAr: 'Ø§ÙØ§Ø­ØªÙØ§Ø¸ Ø¨Ø§ÙØ£Ø¹Ø¶Ø§Ø¡ %',   labelEn: 'Member Retention %',    kind: 'income',  group: 'visits',  isPct: true },
  { key: 'acquisitionFromVisits', labelAr: 'ÙØ³Ø¨Ø© Ø§ÙØªØ­ÙÙÙ %',         labelEn: 'Visit Conversion %',    kind: 'income',  group: 'visits',  isPct: true },
]

/** All target keys as a set for fast lookups */
export const ALL_METRIC_KEYS = new Set(METRIC_DEFS.map(d => d.key))

// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
// Raw target map (what the API returns / UI stores)
// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
export type TargetMap = Record<string, number>  // metricKey ââ target value

// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
// Output row
// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
export type AchievementStatus = 'above' | 'on' | 'below' | 'no_target'

export interface AchievementRow {
  def: MetricDef
  actual: number
  target: number | null    // null = not set
  variance: number | null  // actual ââ target
  achievementPct: number | null  // (actual / target) * 100, null if no target
  status: AchievementStatus
}

// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
// Extract an actual value from MonthlyReport by metric key
// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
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

// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
// Status helpers
// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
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

// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
// Main calculation
// ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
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

/** Empty target map ââ all zeros */
export function emptyTargetMap(): TargetMap {
  return Object.fromEntries(METRIC_DEFS.map(d => [d.key, 0]))
}
