import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
/** PUT /api/departments/[id] ââ update a department */
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params
    const id   = parseInt(rawId)
    const body = await req.json()
    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }
    // If code is being changed, check for conflicts
    if (body.code?.trim()) {
      const conflict = await prisma.department.findFirst({
        where: { code: body.code.trim(), id: { not: id } },
      })
      if (conflict) {
        return NextResponse.json({ error: 'code already exists' }, { status: 409 })
      }
    }
    const dept = await prisma.department.update({
      where: { id },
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
    return NextResponse.json(dept)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({ error: 'Department not found' }, { status: 404 })
    }
    console.error('[API ERROR] PUT /api/departments/[id]', error)
    return NextResponse.json({ error: 'Failed to update department' }, { status: 500 })
  }
}
/** DELETE /api/departments/[id] ââ delete a department (unassigns employees first) */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await params
    const id = parseInt(rawId)
    // Safety: before deleting the department we must handle employees.
    // We reassign employees to another active department if one exists;
    // otherwise we block the delete to protect referential integrity.
    const empCount = await prisma.employee.count({ where: { departmentId: id } })
    if (empCount > 0) {
      // Find another department to absorb the employees
      const fallback = await prisma.department.findFirst({
        where: { id: { not: id }, status: 'active' },
        orderBy: { createdAt: 'asc' },
      })
      if (!fallback) {
        return NextResponse.json(
          { error: 'Cannot delete the only department while it has employees. Add another department first.' },
          { status: 409 },
        )
      }
      // Reassign employees to fallback department
      await prisma.employee.updateMany({
        where: { departmentId: id },
        data:  { departmentId: fallback.id },
      })
    }
    await prisma.department.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({ error: 'Department not found' }, { status: 404 })
    }
    console.error('[API ERROR] DELETE /api/departments/[id]', error)
    return NextResponse.json({ error: 'Failed to delete department' }, { status: 500 })
  }
}
