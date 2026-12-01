import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/branch-age-groups?branchId=X
 * Returns age groups assigned to a branch, joined with AgeGroupConfig labels.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const branchId = searchParams.get('branchId')
  if (!branchId) {
    return NextResponse.json({ error: 'branchId required' }, { status: 400 })
  }

  const rows = await prisma.branchAgeGroup.findMany({
    where: { branchId: parseInt(branchId) },
    orderBy: { id: 'asc' },
  })

  // Join with AgeGroupConfig to get labels
  const ageGroupConfigs = await prisma.ageGroupConfig.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
  })

  const result = rows.map(r => {
    const config = ageGroupConfigs.find(a => a.key === r.ageGroupKey)
    return {
      id:            r.id,
      branchId:      r.branchId,
      ageGroupKey:   r.ageGroupKey,
      priceOverride: r.priceOverride,
      label:         config?.label   ?? r.ageGroupKey,
      labelEn:       config?.labelEn ?? '',
      order:         config?.order   ?? 0,
    }
  })

  return NextResponse.json(result)
}

/**
 * PUT /api/branch-age-groups?branchId=X
 * Replaces all age groups for a branch.
 * Body: { ageGroups: Array<{ ageGroupKey: string; priceOverride?: number | null }> }
 */
export async function PUT(req: Request) {
  const { searchParams } = new URL(req.url)
  const branchId = searchParams.get('branchId')
  if (!branchId) {
    return NextResponse.json({ error: 'branchId required' }, { status: 400 })
  }

  const body = await req.json() as {
    ageGroups: Array<{ ageGroupKey: string; priceOverride?: number | null }>
  }
  const id = parseInt(branchId)

  // Delete existing, then re-create
  await prisma.branchAgeGroup.deleteMany({ where: { branchId: id } })

  if (body.ageGroups?.length) {
    await prisma.branchAgeGroup.createMany({
      data: body.ageGroups.map(ag => ({
        branchId:      id,
        ageGroupKey:   ag.ageGroupKey,
        priceOverride: ag.priceOverride ?? null,
      })),
    })
  }

  return NextResponse.json({ ok: true })
}
