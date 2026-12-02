import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month')
    const year  = searchParams.get('year')

    const now = new Date()
    const m = month ? parseInt(month) : now.getMonth() + 1
    const y = year  ? parseInt(year)  : now.getFullYear()

    const startDate = new Date(y, m - 1, 1)
    const endDate   = new Date(y, m, 0, 23, 59, 59)

    const visitors = await prisma.visitor.findMany({
      where: { visitDate: { gte: startDate, lte: endDate } },
      include: { subscription: true },
      orderBy: { visitDate: 'desc' },
    })

    const total          = visitors.length
    const converted      = visitors.filter(v => v.converted).length
    const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(1) : '0'

    return NextResponse.json({ visitors, total, converted, conversionRate })
  } catch (err) {
    console.error('[API ERROR] GET /api/visitors', err)
    return NextResponse.json({ visitors: [], total: 0, converted: 0, conversionRate: '0' })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }

    // Clear socialPlatform when source is not "social"
    const socialPlatform =
      body.source === 'social' ? (body.socialPlatform?.trim() || null) : null

    const visitor = await prisma.visitor.create({
      data: {
        name:                body.name.trim(),
        phone:               body.phone?.trim()       || null,
        source:              body.source?.trim()      || null,
        socialPlatform,
        referredBy:          body.referredBy?.trim()  || null,
        referredByPlayerId:  body.referredByPlayerId  ? parseInt(body.referredByPlayerId) : null,
        notes:               body.notes?.trim()       || null,
        visitDate:           body.visitDate ? new Date(body.visitDate) : new Date(),
        branchId:            body.branchId  ? parseInt(body.branchId)  : null,
        ageGroupKey:         body.ageGroupKey?.trim() || null,
      },
    })
    return NextResponse.json(visitor, { status: 201 })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return NextResponse.json({ error: 'Duplicate entry' }, { status: 409 })
    }
    console.error('[API ERROR] POST /api/visitors', err)
    return NextResponse.json({ error: 'Failed to create visitor' }, { status: 500 })
  }
}
