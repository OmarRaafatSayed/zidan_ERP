/**
 * GET /api/goals/actuals?timeframe=monthly&period=2026-6
 *
 * Aggregates live DB data for the given timeframe/period and returns
 * actual achieved values for every GoalMetric key.
 */
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { type Timeframe, periodBounds, periodMonths, emptyGoalTargetMap, type GoalTargetMap } from '@/lib/goalMetrics'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const timeframe = (searchParams.get('timeframe') ?? 'monthly') as Timeframe
  const period    = searchParams.get('period') ?? ''

  if (!period) return NextResponse.json({ error: 'period required' }, { status: 400 })

  try {
    const { start, end } = periodBounds(timeframe, period)
    const months          = periodMonths(timeframe, period)

    // ── Subscriptions ────────────────────────────────────────────
    const subs = await prisma.subscription.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        status:    { not: 'cancelled' },
      },
      select: { id: true, playerId: true, amount: true },
    })

    const subscriptionRevenue = subs.reduce((s, r) => s + r.amount, 0)
    const newSubscriptions    = subs.length

    // ── Side income ──────────────────────────────────────────────
    const sideIncomeRows = await prisma.sideIncome.findMany({
      where: {
        OR: months.map(m => ({ month: m.month, year: m.year })),
      },
      select: { amount: true },
    })
    const ancillaryRevenue = sideIncomeRows.reduce((s, r) => s + r.amount, 0)

    // ── Expenses (non-salary) ────────────────────────────────────
    const expenseRows = await prisma.expenseItem.findMany({
      where: {
        OR: months.map(m => ({ month: m.month, year: m.year })),
      },
      select: { fixedAmount: true },
    })
    const totalExpenses = expenseRows.reduce((s, r) => s + (r.fixedAmount ?? 0), 0)

    // ── Salaries ─────────────────────────────────────────────────
    const salaryRows = await prisma.coachSalary.findMany({
      where: {
        OR: months.map(m => ({ month: m.month, year: m.year })),
      },
      select: { totalPaid: true },
    })
    const totalSalaries = salaryRows.reduce((s, r) => s + r.totalPaid, 0)

    // ── Visitors ─────────────────────────────────────────────────
    const visitors = await prisma.visitor.findMany({
      where: { visitDate: { gte: start, lte: end } },
      select: { source: true, converted: true },
    })
    const totalVisitors = visitors.length
    const adVisitors    = visitors.filter(v =>
      v.source && ['حملة','إعلان','اعلان','campaign','ads','تسويق'].some(kw => v.source!.toLowerCase().includes(kw.toLowerCase()))
    ).length
    const converted     = visitors.filter(v => v.converted).length

    // ── Retention (previous period subs) ─────────────────────────
    // For simplicity: use first month of period as reference previous month
    const firstMonth = months[0]
    const prevM = firstMonth.month === 1 ? 12 : firstMonth.month - 1
    const prevY = firstMonth.month === 1 ? firstMonth.year - 1 : firstMonth.year
    const prevStart = new Date(prevY, prevM - 1, 1)
    const prevEnd   = new Date(prevY, prevM, 0, 23, 59, 59, 999)

    const prevSubs = await prisma.subscription.findMany({
      where: { createdAt: { gte: prevStart, lte: prevEnd }, status: { not: 'cancelled' } },
      select: { playerId: true },
    })
    const prevPlayerIds = [...new Set(prevSubs.map(s => s.playerId))]
    const currPlayerSet = new Set(subs.map(s => s.playerId))
    const renewed       = prevPlayerIds.filter(id => currPlayerSet.has(id)).length
    const retentionRate = prevPlayerIds.length > 0
      ? parseFloat(((renewed / prevPlayerIds.length) * 100).toFixed(1))
      : 0

    // ── Attendance rate ───────────────────────────────────────────
    const checkIns = await prisma.checkIn.count({
      where: { checkInAt: { gte: start, lte: end } },
    })
    // Active subscriptions in period (denominator)
    const activeSubs = await prisma.subscription.count({
      where: { createdAt: { gte: start, lte: end }, status: { not: 'cancelled' } },
    })
    // Rough proxy: check-ins / (activeSubs * 4 sessions/week) — capped at 100
    const expectedSessions = activeSubs * 4 * months.length
    const attendanceRate = expectedSessions > 0
      ? parseFloat(Math.min((checkIns / expectedSessions) * 100, 100).toFixed(1))
      : 0

    // ── Aggregated output ─────────────────────────────────────────
    const totalRevenue  = subscriptionRevenue + ancillaryRevenue
    const allExpenses   = totalExpenses + totalSalaries
    const netProfitAbs  = totalRevenue - allExpenses
    // netProfit as % of totalRevenue
    const netProfit = totalRevenue > 0
      ? parseFloat(((netProfitAbs / totalRevenue) * 100).toFixed(1))
      : 0
    const conversionRate = totalVisitors > 0
      ? parseFloat(((converted / totalVisitors) * 100).toFixed(1))
      : 0
    const conversionRateAd = adVisitors > 0
      ? parseFloat(((visitors.filter(v => v.converted && v.source && ['حملة','إعلان','اعلان','campaign','ads','تسويق'].some(kw => v.source!.toLowerCase().includes(kw.toLowerCase()))).length / adVisitors) * 100).toFixed(1))
      : 0

    const actuals: GoalTargetMap = {
      ...emptyGoalTargetMap(),
      totalRevenue,
      subscriptionRevenue,
      ancillaryRevenue,
      netProfit,
      totalVisitors,
      adVisitors,
      newSubscriptions,
      conversionRate,
      conversionRateAd,
      retentionRate,
      attendanceRate,
    }

    return NextResponse.json({ timeframe, period, actuals })
  } catch (err) {
    console.error('[API ERROR] GET /api/goals/actuals', err)
    return NextResponse.json({ timeframe, period, actuals: emptyGoalTargetMap() })
  }
}
