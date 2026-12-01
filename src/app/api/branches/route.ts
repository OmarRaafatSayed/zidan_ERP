import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const branches = await prisma.branch.findMany({
    include: {
      _count: {
        select: { subscriptions: true, checkIns: true },
      },
      ageGroups: {
        orderBy: { id: 'asc' },
      },
    },
    orderBy: { id: 'asc' },
  })

  // Join ageGroup labels from AgeGroupConfig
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
}

export async function POST(req: Request) {
  const body = await req.json()
  const branch = await prisma.branch.create({
    data: { name: body.name },
  })
  return NextResponse.json(branch, { status: 201 })
}

export async function PUT(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  const body = await req.json()
  const branch = await prisma.branch.update({
    where: { id: parseInt(id) },
    data:  { name: body.name },
  })
  return NextResponse.json(branch)
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  try {
    await prisma.branch.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: 'لا يمكن حذف الفرع لوجود بيانات مرتبطة به' },
      { status: 409 },
    )
  }
}
