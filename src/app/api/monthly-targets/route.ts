/**
 * GET    /api/monthly-targets?month=M&year=Y
 *   Returns { targets: Record<metricKey, number> } for the given month/year.
 *   Missing keys default to 0.
 *
 * PUT    /api/monthly-targets
 *   Body: { month, year, targets: Record<metricKey, number> }
 *   Upserts each key independently ââ only provided keys are written,
 *   other months' data is never touched.
 *
 * DELETE /api/monthly-targets?month=M&year=Y
 *   Deletes all target rows for the given month/year (resets to no targets).
 *   Other months are never touched.
 */
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ALL_METRIC_KEYS, emptyTargetMap } from '@/lib/targetMetrics'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const month = parseInt(searchParams.get('month') ?? '1')
  const year  = parseInt(searchParams.get('year')  ?? String(new Date().getFullYear()))

  if (!month || !year) {
    return NextResponse.json({ error: 'month and year are required' }, { status: 400 })
  }

  try {
    const rows = await prisma.monthlyTarget.findMany({
      where: { month, year },
      select: { metricKey: true, target: true },
    })

    // Merge DB rows into a full map (defaults 0 for missing keys)
    const targets = emptyTargetMap()
    for (const row of rows) {
      if (ALL_METRIC_KEYS.has(row.metricKey)) {
        targets[row.metricKey] = row.target
      }
    }

    return NextResponse.json({ month, year, targets })
  } catch (err) {
    console.error('[API ERROR] GET /api/monthly-targets', err)
    return NextResponse.json({ month, year, targets: emptyTargetMap() })
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json() as {
      month: number
      year: number
      targets: Record<string, number>
    }
    const { month, year, targets } = body

    if (!month || !year || !targets) {
      return NextResponse.json({ error: 'month, year, and targets are required' }, { status: 400 })
    }

    // Upsert each metric key individually
    const ops = Object.entries(targets)
      .filter(([key]) => ALL_METRIC_KEYS.has(key))
      .map(([metricKey, target]) =>
        prisma.monthlyTarget.upsert({
          where: { month_year_metricKey: { month, year, metricKey } },
          create: { month, year, metricKey, target: Number(target) },
          update: { target: Number(target) },
        })
      )

    await prisma.$transaction(ops)

    return NextResponse.json({ ok: true, month, year, saved: ops.length })
  } catch (err) {
    console.error('[API ERROR] PUT /api/monthly-targets', err)
    return NextResponse.json({ error: 'Failed to save targets' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const month = parseInt(searchParams.get('month') ?? '0')
    const year  = parseInt(searchParams.get('year')  ?? '0')

    if (!month || !year) {
      return NextResponse.json({ error: 'month and year are required' }, { status: 400 })
    }

    const { count } = await prisma.monthlyTarget.deleteMany({ where: { month, year } })
    return NextResponse.json({ ok: true, deleted: count })
  } catch (err) {
    console.error('[API ERROR] DELETE /api/monthly-targets', err)
    return NextResponse.json({ error: 'Failed to delete targets' }, { status: 500 })
  }
}
