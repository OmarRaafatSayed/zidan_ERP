import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

/**
 * GET /api/branch-age-groups?branchId=X
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const branchId = searchParams.get('branchId')
    if (!branchId) {
      return NextResponse.json({ error: 'branchId required' }, { status: 400 })
    }

    const rows = await prisma.branchAgeGroup.findMany({
      where: { branchId: parseInt(branchId) },
      orderBy: { id: 'asc' },
    })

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
  } catch (err) {
    console.error('GET /api/branch-age-groups error:', err)
    return NextResponse.json({ error: 'Failed to fetch branch age groups' }, { status: 500 })
  }
}

/**
 * PUT /api/branch-age-groups?branchId=X
 * Replaces all age groups for a branch atomically.
 * Body: { ageGroups: Array<{ ageGroupKey: string; priceOverride?: number | null }> }
 */
export async function PUT(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const branchId = searchParams.get('branchId')
    if (!branchId) {
      return NextResponse.json({ error: 'branchId required' }, { status: 400 })
    }

    const id = parseInt(branchId)
    if (isNaN(id)) {
      return NextResponse.json({ error: 'branchId must be a number' }, { status: 400 })
    }

    const body = await req.json() as {
      ageGroups?: Array<{ ageGroupKey: string; priceOverride?: number | null }>
    }

    if (!Array.isArray(body.ageGroups)) {
      return NextResponse.json({ error: 'ageGroups array required' }, { status: 400 })
    }

    // Validate that the branch exists
    const branch = await prisma.branch.findUnique({ where: { id } })
    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }

    // Validate ageGroupKeys exist in AgeGroupConfig
    const validKeys = await prisma.ageGroupConfig.findMany({ select: { key: true } })
    const validKeySet = new Set(validKeys.map(k => k.key))
    const invalidKeys = body.ageGroups
      .map(ag => ag.ageGroupKey)
      .filter(k => !validKeySet.has(k))

    if (invalidKeys.length > 0) {
      return NextResponse.json(
        { error: `Invalid ageGroupKey(s): ${invalidKeys.join(', ')}` },
        { status: 400 },
      )
    }

    // Atomic replace: delete all then re-insert
    await prisma.$transaction([
      prisma.branchAgeGroup.deleteMany({ where: { branchId: id } }),
      ...(body.ageGroups.length > 0
        ? [prisma.branchAgeGroup.createMany({
            data: body.ageGroups.map(ag => ({
              branchId:      id,
              ageGroupKey:   ag.ageGroupKey,
              priceOverride: ag.priceOverride ?? null,
            })),
          })]
        : []),
    ])

    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return NextResponse.json({ error: 'Duplicate ageGroupKey in request' }, { status: 409 })
    }
    console.error('PUT /api/branch-age-groups error:', err)
    return NextResponse.json({ error: 'Failed to save branch age groups' }, { status: 500 })
  }
}
