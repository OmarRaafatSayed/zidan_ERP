import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const coaches = await prisma.coach.findMany({
      include: { salaries: { orderBy: { createdAt: 'desc' }, take: 3 } },
      orderBy: { name: 'asc' },
    })
    return NextResponse.json(coaches)
  } catch (err) {
    console.error('[API ERROR] GET /api/coaches', err)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }
    const salary = parseFloat(body.baseSalary)
    if (isNaN(salary) || salary < 0) {
      return NextResponse.json({ error: 'baseSalary must be a non-negative number' }, { status: 400 })
    }

    const coach = await prisma.coach.create({
      data: {
        name:       body.name.trim(),
        phone:      body.phone?.trim() || null,
        baseSalary: salary,
        bonusRate:  body.bonusRate ? parseFloat(body.bonusRate) : 0,
      },
    })
    return NextResponse.json(coach, { status: 201 })
  } catch (err) {
    console.error('[API ERROR] POST /api/coaches', err)
    return NextResponse.json({ error: 'Failed to create coach' }, { status: 500 })
  }
}
