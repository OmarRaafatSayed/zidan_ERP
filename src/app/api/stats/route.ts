/**
 * GET /api/stats?month=M&year=Y
 *
 * Legacy dashboard endpoint — kept for backward compatibility.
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

  // ── Branch stats ───────────────────────────────────────────────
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

  // ── Subscriptions this month ────────────────────────────────────
  const monthSubscriptions = await prisma.subscription.findMany({
    where: {
      createdAt: { gte: startDate, lte: endDate },
      status:    { not: 'cancelled' },
    },
    select: { id: true, playerId: true, amount: true, status: true, createdAt: true },
  })

  // ── Previous month subscriptions (retention) ───────────────────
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

  // ── Side income ─────────────────────────────────────────────────
  const sideIncomeData = await prisma.sideIncome.findMany({
    where: { month: m, year: y },
    select: { amount: true },
  })
  const sideIncomeTotal = sideIncomeData.reduce((s, i) => s + i.amount, 0)

  // ── Expenses ────────────────────────────────────────────────────
  const expenses = await prisma.expenseItem.findMany({
    where: { month: m, year: y },
    select: { id: true, name: true, percentage: true, fixedAmount: true, isCore: true, month: true, year: true },
  })

  // ── Salaries: CoachSalary (per-month) + Employee fixed salaries ────
  const coachSalaries = await prisma.coachSalary.findMany({
    where: { month: m, year: y },
    include: { coach: true },
  })

  const activeEmployees = await prisma.employee.findMany({
    where: { status: 'active' },
    select: { id: true, name: true, jobTitle: true, salary: true },
  })

  // Build unified staff payroll list
  const staffPayroll: { id: number; name: string; role: string; base: number; bonus: number; total: number }[] = [
    ...coachSalaries.map(s => ({
      id:    s.id,
      name:  s.coach.name,
      role:  'مدرب',
      base:  s.baseSalary,
      bonus: s.bonusAmount,
      total: s.totalPaid,
    })),
    ...activeEmployees.map(e => ({
      id:    e.id + 100000,   // offset to avoid id collision
      name:  e.name,
      role:  e.jobTitle,
      base:  e.salary,
      bonus: 0,
      total: e.salary,
    })),
  ]

  const totalEmployeeSalaries = staffPayroll.reduce((s, e) => s + e.total, 0)

  // ── Visitors ────────────────────────────────────────────────────
  const visitors = await prisma.visitor.findMany({
    where: { visitDate: { gte: startDate, lte: endDate } },
    select: { id: true, source: true, converted: true },
  })

  const totalPlayers = await prisma.player.count()

  // ── Centralised calculation ─────────────────────────────────────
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
    salaries: coachSalaries.map(s => ({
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

  // ── Backward-compat response shape ──────────────────────────────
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

    // Expenses (clean shape — only what the UI needs)
    expensesBreakdown: report.expenses.items.map(i => ({
      id:               i.id,
      name:             i.name,
      calculatedAmount: i.amount,
    })),
    totalExpenses: report.expenses.total - report.expenses.salaries,

    // Salaries — unified staff payroll (coaches + employees)
    staffPayroll,
    totalSalaries: totalEmployeeSalaries,

    // Net profit
    netProfit: report.netProfit,

    // Visitors (old shape)
    visitors: {
      total:          report.visits,
      converted:      report.customerAcquisition,
      conversionRate: report.acquisitionFromVisits.percentage.toFixed(1),
    },

    // ── New report metrics (all new consumers should use these) ──
    report,
  })
  } catch (error) {
    console.error('[API ERROR] GET /api/stats', error)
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
      staffPayroll: [],
      totalSalaries: 0,
      netProfit: 0,
      visitors: { total: 0, converted: 0, conversionRate: '0' },
      report: emptyReport,
      _degraded: true,
    })
  }
}
