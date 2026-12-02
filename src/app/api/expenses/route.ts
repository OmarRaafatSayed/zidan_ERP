import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
/**
 * GET /api/expenses?month=M&year=Y
 * Returns all expense items for the given month/year.
 * Includes `notes` so the finance page can display it.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const month = searchParams.get('month')
  const year  = searchParams.get('year')
  const now = new Date()
  const m = month ? parseInt(month) : now.getMonth() + 1
  const y = year  ? parseInt(year)  : now.getFullYear()

  try {
    const expenses = await prisma.expenseItem.findMany({
      where:   { month: m, year: y },
      orderBy: { createdAt: 'asc' },
      select: {
        id:          true,
        name:        true,
        percentage:  true,   // legacy ââ may be non-null for old records
        fixedAmount: true,
        notes:       true,
        // isCore and month/year are intentionally omitted from the client response;
        // they are DB-level fields that have no bearing on UI rendering.
      },
    })
    return NextResponse.json(expenses)
  } catch (error) {
    console.error('[API ERROR] GET /api/expenses', error)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}
/**
 * POST /api/expenses
 * Creates a new expense item.
 * The UI always sends percentage=null and a fixedAmount.
 * percentage is accepted but not required (backward compat with any script imports).
 */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    const expense = await prisma.expenseItem.create({
      data: {
        name:        body.name,
        fixedAmount: body.fixedAmount ? parseFloat(body.fixedAmount) : null,
        percentage:  body.percentage  ? parseFloat(body.percentage)  : null,
        notes:       body.notes ?? null,
        month:       body.month,
        year:        body.year,
        // isCore: always true ââ field kept only because it exists in the schema.
        // It has no effect on any calculation in the system.
        isCore: true,
      },
    })
    return NextResponse.json(expense, { status: 201 })
  } catch (error) {
    console.error('[API ERROR] POST /api/expenses', error)
    return NextResponse.json({ error: 'Failed to create expense' }, { status: 500 })
  }
}
/** DELETE /api/expenses?id=N */
export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    await prisma.expenseItem.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 })
    }
    console.error('[API ERROR] DELETE /api/expenses', error)
    return NextResponse.json({ error: 'Failed to delete expense' }, { status: 500 })
  }
}
