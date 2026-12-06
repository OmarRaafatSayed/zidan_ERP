/**
 * goalMetrics.ts
 * ─────────────────────────────────────────────────────────────
 * Metric definitions and pure calculations for the Goals system.
 * Supports monthly / quarterly / annual timeframes.
 */

// ── Timeframe ──────────────────────────────────────────────────
export type Timeframe = 'monthly' | 'quarterly' | 'annual'

/** Build a canonical period string from timeframe + selectors */
export function buildPeriod(tf: Timeframe, year: number, month?: number, quarter?: number): string {
  if (tf === 'monthly')   return `${year}-${month ?? 1}`
  if (tf === 'quarterly') return `${year}-Q${quarter ?? 1}`
  return `${year}`
}

/** Parse period string back to { year, month?, quarter? } */
export function parsePeriod(tf: Timeframe, period: string): { year: number; month?: number; quarter?: number } {
  if (tf === 'monthly') {
    const [y, m] = period.split('-').map(Number)
    return { year: y, month: m }
  }
  if (tf === 'quarterly') {
    const [y, q] = period.split('-Q')
    return { year: Number(y), quarter: Number(q) }
  }
  return { year: Number(period) }
}

/** Exact [startDate, endDate] for a given timeframe + period */
export function periodBounds(tf: Timeframe, period: string): { start: Date; end: Date } {
  const p = parsePeriod(tf, period)
  if (tf === 'monthly') {
    const m = p.month!
    return {
      start: new Date(p.year, m - 1, 1),
      end:   new Date(p.year, m, 0, 23, 59, 59, 999),
    }
  }
  if (tf === 'quarterly') {
    const q  = p.quarter!          // 1-4
    const sm = (q - 1) * 3         // start month index (0-based)
    return {
      start: new Date(p.year, sm, 1),
      end:   new Date(p.year, sm + 3, 0, 23, 59, 59, 999),
    }
  }
  // annual
  return {
    start: new Date(p.year, 0, 1),
    end:   new Date(p.year, 11, 31, 23, 59, 59, 999),
  }
}

/** Months array inside a period (for expense/sideIncome month-keyed queries) */
export function periodMonths(tf: Timeframe, period: string): Array<{ month: number; year: number }> {
  const p = parsePeriod(tf, period)
  if (tf === 'monthly') return [{ month: p.month!, year: p.year }]
  if (tf === 'quarterly') {
    const q  = p.quarter!
    const sm = (q - 1) * 3 + 1   // start month 1-based
    return Array.from({ length: 3 }, (_, i) => ({ month: sm + i, year: p.year }))
  }
  return Array.from({ length: 12 }, (_, i) => ({ month: i + 1, year: p.year }))
}

// ── Metric registry ────────────────────────────────────────────
export interface GoalMetricDef {
  key: string
  labelAr: string
  labelEn: string
  group: 'financial' | 'growth' | 'conversion'
  kind: 'income' | 'expense' | 'pct'
  unit?: 'currency' | 'count' | 'pct'
}

export const GOAL_METRICS: GoalMetricDef[] = [
  // Financial
  { key: 'totalRevenue',         labelAr: 'إجمالي الإيرادات',       labelEn: 'Total Revenue',          group: 'financial',   kind: 'income',  unit: 'currency' },
  { key: 'subscriptionRevenue',  labelAr: 'إيرادات الاشتراكات',     labelEn: 'Subscriptions Revenue',  group: 'financial',   kind: 'income',  unit: 'currency' },
  { key: 'ancillaryRevenue',     labelAr: 'إيرادات إضافية',         labelEn: 'Ancillary Revenue',      group: 'financial',   kind: 'income',  unit: 'currency' },
  { key: 'netProfit',            labelAr: 'صافي الربح',              labelEn: 'Net Profit',             group: 'financial',   kind: 'pct',     unit: 'pct' },
  // Growth & Acquisition
  { key: 'totalVisitors',        labelAr: 'إجمالي الزيارات',         labelEn: 'Total Visitors',         group: 'growth',      kind: 'income',  unit: 'count' },
  { key: 'adVisitors',           labelAr: 'زيارات الإعلانات',        labelEn: 'Ad-Driven Visitors',     group: 'growth',      kind: 'income',  unit: 'count' },
  { key: 'newSubscriptions',     labelAr: 'الاشتراكات الجديدة',      labelEn: 'New Subscriptions',      group: 'growth',      kind: 'income',  unit: 'count' },
  // Conversion, Retention & Attendance
  { key: 'conversionRate',       labelAr: 'نسبة التحويل (إجمالي)',   labelEn: 'Overall Conversion %',   group: 'conversion',  kind: 'pct',     unit: 'pct' },
  { key: 'conversionRateAd',     labelAr: 'نسبة التحويل (إعلانات)', labelEn: 'Ad Conversion %',        group: 'conversion',  kind: 'pct',     unit: 'pct' },
  { key: 'retentionRate',        labelAr: 'الاحتفاظ بالأعضاء',      labelEn: 'Member Retention %',     group: 'conversion',  kind: 'pct',     unit: 'pct' },
  { key: 'attendanceRate',       labelAr: 'نسبة الحضور',             labelEn: 'Attendance Rate %',      group: 'conversion',  kind: 'pct',     unit: 'pct' },
]

export const GOAL_METRIC_KEYS = new Set(GOAL_METRICS.map(m => m.key))
export type GoalTargetMap = Record<string, number>

export function emptyGoalTargetMap(): GoalTargetMap {
  return Object.fromEntries(GOAL_METRICS.map(m => [m.key, 0]))
}

// ── Achievement computation ────────────────────────────────────
export type GoalStatus = 'achieved' | 'in_progress' | 'behind' | 'no_target'

export interface GoalRow {
  def: GoalMetricDef
  target: number | null
  actual: number
  remaining: number    // positive = still needed; negative = exceeded
  completionPct: number | null
  status: GoalStatus
}

function goalStatus(kind: GoalMetricDef['kind'], pct: number): GoalStatus {
  if (kind === 'expense') {
    if (pct <= 100) return 'achieved'
    if (pct <= 110) return 'in_progress'
    return 'behind'
  }
  if (pct >= 100) return 'achieved'
  if (pct >= 70)  return 'in_progress'
  return 'behind'
}

export function computeGoalRows(
  targets: GoalTargetMap,
  actuals: GoalTargetMap,
): GoalRow[] {
  return GOAL_METRICS.map(def => {
    const actual = actuals[def.key] ?? 0
    const rawTarget = targets[def.key]
    const target = rawTarget !== undefined && rawTarget > 0 ? rawTarget : null

    if (target === null) {
      return { def, target: null, actual, remaining: 0, completionPct: null, status: 'no_target' as GoalStatus }
    }

    const completionPct = parseFloat(((actual / target) * 100).toFixed(1))
    const remaining     = parseFloat((target - actual).toFixed(2))
    const status        = goalStatus(def.kind, completionPct)

    return { def, target, actual, remaining, completionPct, status }
  })
}

/** Time elapsed % for the current period (for pace indicator) - pass Date.now() from component */
export function timeElapsedPct(tf: Timeframe, period: string, nowMs: number): number {
  const { start, end } = periodBounds(tf, period)
  if (nowMs <= start.getTime()) return 0
  if (nowMs >= end.getTime())   return 100
  return parseFloat(((nowMs - start.getTime()) / (end.getTime() - start.getTime()) * 100).toFixed(1))
}
