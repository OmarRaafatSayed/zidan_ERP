/**
 * GET /api/stats?month=M&year=Y
 *
 * Legacy dashboard endpoint   kept for backward compatibility.
 * Net profit and visitor conversion now derive from reportMetrics.ts
 * so they stay in sync with the /api/report endpoint.
 */
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { computeMonthlyReport } from '@/lib/reportMetrics'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const now = new Date()
  const m = searchParams.get('month') ? parseInt(searchParams.get('month')!) : now.getMonth() + 1
  const y = searchParams.get('year')  ? parseInt(searchParams.get('year')!)  : now.getFullYear()

  try {
  const startDate = new Date(y, m - 1, 1)
  const endDate   = new Date(y, m, 0, 23, 59, 59, 999)

  // Previous month for retention
  const prevM = m === 1 ? 12 : m - 1
  const prevY = m === 1 ? y - 1 : y
  const startPrev = new Date(prevY, prevM - 1, 1)
  const endPrev   = new Date(prevY, prevM, 0, 23, 59, 59, 999)

  // â”â” Branch stats â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const branches = await prisma.branch.findMany({
    include: {
      subscriptions: { where: { status: 'active' } },
    },
  })
  const branchStats = branches.map(b => ({
    id: b.id,
    name: b.name,
    activeSubscriptions: b.subscriptions.length,
  }))

  // â”â” Subscriptions this month â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const monthSubscriptions = await prisma.subscription.findMany({
    where: {
      createdAt: { gte: startDate, lte: endDate },
      status:    { not: 'cancelled' },
    },
    select: { id: true, playerId: true, amount: true, status: true, createdAt: true },
  })

  // â”â” Previous month subscriptions (retention) â”â”â”â”â”â”â”â”â”â”â”â”â”
  const prevSubscriptions = await prisma.subscription.findMany({
    where: {
      createdAt: { gte: startPrev, lte: endPrev },
      status:    { not: 'cancelled' },
    },
    select: { playerId: true, amount: true, status: true, createdAt: true, id: true },
  })
  const prevPlayerIds  = [...new Set(prevSubscriptions.map(s => s.playerId))]
  const currPlayerSet  = new Set(monthSubscriptions.map(s => s.playerId))
  const renewedIds     = prevPlayerIds.filter(id => currPlayerSet.has(id))

  // â”â” Side income â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const sideIncomeData = await prisma.sideIncome.findMany({
    where: { month: m, year: y },
    select: { amount: true },
  })
  const sideIncomeTotal = sideIncomeData.reduce((s, i) => s + i.amount, 0)

  // â”â” Expenses â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const expenses = await prisma.expenseItem.findMany({
    where: { month: m, year: y },
    select: { id: true, name: true, percentage: true, fixedAmount: true, isCore: true, month: true, year: true },
  })

  // â”â” Salaries â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const salaries = await prisma.coachSalary.findMany({
    where: { month: m, year: y },
    include: { coach: true },
  })

  // â”â” Visitors â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const visitors = await prisma.visitor.findMany({
    where: { visitDate: { gte: startDate, lte: endDate } },
    select: { id: true, source: true, converted: true },
  })

  // â”â” Monthly goals â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const goals = await prisma.monthlyGoal.findMany({
    where: { month: m, year: y },
    include: { branch: true },
  })

  const totalPlayers = await prisma.player.count()

  // â”â” Centralised calculation â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const report = computeMonthlyReport({
    month: m,
    year:  y,
    currentMonthSubscriptions: monthSubscriptions,
    previousMonthSubscriptions: prevSubscriptions,
    renewedPlayerIds: renewedIds,
    previousMonthPlayerIds: prevPlayerIds,
    playersCount: totalPlayers,
    sideIncomeTotal,
    expenses,
    salaries: salaries.map(s => ({
      id: s.id,
      coachId: s.coachId,
      baseSalary: s.baseSalary,
      bonusAmount: s.bonusAmount,
      totalPaid: s.totalPaid,
      paid: s.paid,
      coach: { name: s.coach.name },
    })),
    visitors,
  })

  // â”â” Goals progress â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  const goalsData = goals.map(g => {
    const branchSubs = branchStats.find(b => b.id === g.branchId)
    const achieved   = branchSubs?.activeSubscriptions ?? 0
    return {
      branchId:   g.branchId,
      branchName: g.branch.name,
      target:     g.targetCount,
      achieved,
      gap: g.targetCount - achieved,
      pct: g.targetCount > 0 ? ((achieved / g.targetCount) * 100).toFixed(1) : '0',
    }
  })

  // â”â” Backward-compat response shape â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
  // Keeps existing field names for the dashboard page while also
  // exposing the new report fields under a `report` key.
  return NextResponse.json({
    month: m,
    year:  y,
    branchStats,
    totalPlayers,

    // Income (old names kept)
    subscriptionIncome:  report.incomeFromSubscription,
    totalSubscriptions:  monthSubscriptions.length,
    sideIncomeTotal:     report.otherRevenues,
    totalIncome:         report.totalIncome,

    // Expenses (clean shape   only what the UI needs)
    expensesBreakdown: report.expenses.items.map(i => ({
      id:               i.id,
      name:             i.name,
      calculatedAmount: i.amount,
    })),
    totalExpenses: report.expenses.total - report.expenses.salaries, // exclude salaries (kept separate)

    // Salaries (full objects for salary card)
    salaries,
    totalSalaries: report.expenses.salaries,

    // Net profit
    netProfit: report.netProfit,

    // Visitors (old shape)
    visitors: {
      total:          report.visits,
      converted:      report.customerAcquisition,
      conversionRate: report.acquisitionFromVisits.percentage.toFixed(1),
    },

    // Goals
    goals: goalsData,

    // â”â” New report metrics (all new consumers should use these) â”â”
    report,
  })
  } catch (error) {
    console.error('[API ERROR] GET /api/stats', error)
    // DB unreachable / schema mismatch: return a valid zeroed payload so the
    // dashboard renders empty state instead of crashing on a 500 body.
    const emptyReport = computeMonthlyReport({
      month: m,
      year:  y,
      currentMonthSubscriptions: [],
      previousMonthSubscriptions: [],
      renewedPlayerIds: [],
      previousMonthPlayerIds: [],
      playersCount: 0,
      sideIncomeTotal: 0,
      expenses: [],
      salaries: [],
      visitors: [],
    })
    return NextResponse.json({
      month: m,
      year:  y,
      branchStats: [],
      totalPlayers: 0,
      subscriptionIncome: 0,
      totalSubscriptions: 0,
      sideIncomeTotal: 0,
      totalIncome: 0,
      expensesBreakdown: [],
      totalExpenses: 0,
      salaries: [],
      totalSalaries: 0,
      netProfit: 0,
      visitors: { total: 0, converted: 0, conversionRate: '0' },
      goals: [],
      report: emptyReport,
      _degraded: true,
    })
  }
}
