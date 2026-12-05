/**
 * GET  /api/goals?timeframe=monthly&period=2026-6
 *   Returns { targets: GoalTargetMap }
 *
 * PUT  /api/goals
 *   Body: { timeframe, period, targets: GoalTargetMap }
 *   Upserts each metric key independently.
 */
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { GOAL_METRIC_KEYS, emptyGoalTargetMap } from '@/lib/goalMetrics'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const timeframe = searchParams.get('timeframe') ?? 'monthly'
  const period    = searchParams.get('period') ?? ''

  if (!period) return NextResponse.json({ error: 'period required' }, { status: 400 })

  try {
    const rows = await prisma.goalTarget.findMany({
      where: { timeframe, period },
      select: { metricKey: true, target: true },
    })

    const targets = emptyGoalTargetMap()
    for (const row of rows) {
      if (GOAL_METRIC_KEYS.has(row.metricKey)) targets[row.metricKey] = row.target
    }

    return NextResponse.json({ timeframe, period, targets })
  } catch (err) {
    console.error('[API ERROR] GET /api/goals', err)
    return NextResponse.json({ timeframe, period, targets: emptyGoalTargetMap() })
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json() as { timeframe: string; period: string; targets: Record<string, number> }
    const { timeframe, period, targets } = body

    if (!timeframe || !period || !targets) {
      return NextResponse.json({ error: 'timeframe, period, and targets are required' }, { status: 400 })
    }

    const ops = Object.entries(targets)
      .filter(([key]) => GOAL_METRIC_KEYS.has(key))
      .map(([metricKey, target]) =>
        prisma.goalTarget.upsert({
          where: { timeframe_period_metricKey: { timeframe, period, metricKey } },
          create: { timeframe, period, metricKey, target: Number(target) },
          update: { target: Number(target) },
        })
      )

    await prisma.$transaction(ops)
    return NextResponse.json({ ok: true, saved: ops.length })
  } catch (err) {
    console.error('[API ERROR] PUT /api/goals', err)
    return NextResponse.json({ error: 'Failed to save goals' }, { status: 500 })
  }
}
