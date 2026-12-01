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

    const items = await prisma.sideIncome.findMany({
      where: { month: m, year: y },
      orderBy: { date: 'desc' },
    })
    const total = items.reduce((sum, i) => sum + i.amount, 0)
    return NextResponse.json({ items, total })
  } catch (err) {
    console.error('GET /api/side-income error:', err)
    return NextResponse.json({ error: 'Failed to fetch side income' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    if (!body.description?.trim()) {
      return NextResponse.json({ error: 'description is required' }, { status: 400 })
    }
    const amount = parseFloat(body.amount)
    if (isNaN(amount) || amount < 0) {
      return NextResponse.json({ error: 'amount must be a non-negative number' }, { status: 400 })
    }
    if (!body.month || !body.year) {
      return NextResponse.json({ error: 'month and year are required' }, { status: 400 })
    }

    const now = new Date()
    const item = await prisma.sideIncome.create({
      data: {
        description: body.description.trim(),
        amount,
        date:  body.date ? new Date(body.date) : now,
        month: parseInt(body.month),
        year:  parseInt(body.year),
      },
    })
    return NextResponse.json(item, { status: 201 })
  } catch (err) {
    console.error('POST /api/side-income error:', err)
    return NextResponse.json({ error: 'Failed to create side income entry' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    await prisma.sideIncome.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return NextResponse.json({ error: 'Entry not found' }, { status: 404 })
    }
    console.error('DELETE /api/side-income error:', err)
    return NextResponse.json({ error: 'Failed to delete entry' }, { status: 500 })
  }
}
