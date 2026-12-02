import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
/** GET /api/departments?q=... ââ list all departments with employee count */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const q = searchParams.get('q') || ''
    const departments = await prisma.department.findMany({
      where: q
        ? { name: { contains: q } }
        : undefined,
      include: {
        _count: { select: { employees: true } },
        employees: {
          select: {
            id: true, name: true, jobTitle: true,
            phone: true, email: true, salary: true,
            joinDate: true, status: true, notes: true,
            departmentId: true, createdAt: true, updatedAt: true,
          },
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { createdAt: 'asc' },
    })
    return NextResponse.json(departments)
  } catch (error) {
    console.error('[API ERROR] GET /api/departments', error)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}
/** POST /api/departments ââ create a new department */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }
    // Check for duplicate code
    if (body.code?.trim()) {
      const existing = await prisma.department.findUnique({
        where: { code: body.code.trim() },
      })
      if (existing) {
        return NextResponse.json({ error: 'code already exists' }, { status: 409 })
      }
    }
    const dept = await prisma.department.create({
      data: {
        name:        body.name.trim(),
        code:        body.code?.trim() || null,
        description: body.description?.trim() || null,
        head:        body.head?.trim() || null,
        status:      body.status || 'active',
      },
      include: {
        _count: { select: { employees: true } },
        employees: true,
      },
    })
    return NextResponse.json(dept, { status: 201 })
  } catch (error) {
    console.error('[API ERROR] POST /api/departments', error)
    return NextResponse.json({ error: 'Failed to create department' }, { status: 500 })
  }
}
