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

    const goals = await prisma.monthlyGoal.findMany({
      where: { month: m, year: y },
      include: { branch: true },
    })
    return NextResponse.json(goals)
  } catch (err) {
    console.error('[API ERROR] GET /api/goals', err)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    if (!body.branchId)    return NextResponse.json({ error: 'branchId is required' },    { status: 400 })
    if (!body.month)       return NextResponse.json({ error: 'month is required' },       { status: 400 })
    if (!body.year)        return NextResponse.json({ error: 'year is required' },        { status: 400 })
    if (body.targetCount === undefined || body.targetCount === null) {
      return NextResponse.json({ error: 'targetCount is required' }, { status: 400 })
    }

    const existing = await prisma.monthlyGoal.findFirst({
      where: {
        branchId: parseInt(body.branchId),
        month:    parseInt(body.month),
        year:     parseInt(body.year),
      },
    })

    if (existing) {
      const updated = await prisma.monthlyGoal.update({
        where: { id: existing.id },
        data:  { targetCount: parseInt(body.targetCount) },
      })
      return NextResponse.json(updated)
    }

    const goal = await prisma.monthlyGoal.create({
      data: {
        branchId:    parseInt(body.branchId),
        month:       parseInt(body.month),
        year:        parseInt(body.year),
        targetCount: parseInt(body.targetCount),
      },
    })
    return NextResponse.json(goal, { status: 201 })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }
    console.error('[API ERROR] POST /api/goals', err)
    return NextResponse.json({ error: 'Failed to save goal' }, { status: 500 })
  }
}
