import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export async function GET() {
  try {
    const branches = await prisma.branch.findMany({
      include: {
        _count: { select: { subscriptions: true, checkIns: true } },
        ageGroups: { orderBy: { id: 'asc' } },
      },
      orderBy: { id: 'asc' },
    })

    const ageGroupConfigs = await prisma.ageGroupConfig.findMany({
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
    })

    const result = branches.map(b => ({
      ...b,
      ageGroups: b.ageGroups.map(ag => {
        const cfg = ageGroupConfigs.find(c => c.key === ag.ageGroupKey)
        return {
          id:            ag.id,
          ageGroupKey:   ag.ageGroupKey,
          priceOverride: ag.priceOverride,
          label:         cfg?.label   ?? ag.ageGroupKey,
          labelEn:       cfg?.labelEn ?? '',
        }
      }),
    }))

    return NextResponse.json(result)
  } catch (err) {
    console.error('[API ERROR] GET /api/branches', err)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }
    const branch = await prisma.branch.create({
      data: { name: body.name.trim() },
    })
    return NextResponse.json(branch, { status: 201 })
  } catch (err) {
    console.error('[API ERROR] POST /api/branches', err)
    return NextResponse.json({ error: 'Failed to create branch' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const body = await req.json()
    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }

    const branch = await prisma.branch.update({
      where: { id: parseInt(id) },
      data:  { name: body.name.trim() },
    })
    return NextResponse.json(branch)
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }
    console.error('[API ERROR] PUT /api/branches', err)
    return NextResponse.json({ error: 'Failed to update branch' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    await prisma.branch.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2025') {
        return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
      }
      if (err.code === 'P2003') {
        return NextResponse.json(
          { error: 'ÙØ§ ÙÙâ¦ÙÙ Ø­Ø°Ù Ø§ÙÙØ±Ø¹ ÙÙØ¬ÙØ¯ Ø¨ÙØ§ÙØ§Øª Ùâ¦Ø±ØªØ¨Ø·Ø© Ø¨Ù' },
          { status: 409 },
        )
      }
    }
    console.error('[API ERROR] DELETE /api/branches', err)
    return NextResponse.json({ error: 'Failed to delete branch' }, { status: 500 })
  }
}
