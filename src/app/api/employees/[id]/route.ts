import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/** PUT /api/employees/[id] — update or transfer an employee */
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params
  const id   = parseInt(rawId)
  const body = await req.json()

  if (!body.name?.trim())     return NextResponse.json({ error: 'name is required' },     { status: 400 })
  if (!body.jobTitle?.trim()) return NextResponse.json({ error: 'jobTitle is required' }, { status: 400 })

  const employee = await prisma.employee.update({
    where: { id },
    data: {
      name:         body.name.trim(),
      jobTitle:     body.jobTitle.trim(),
      phone:        body.phone?.trim()    || null,
      email:        body.email?.trim()    || null,
      salary:       parseFloat(body.salary) || 0,
      joinDate:     body.joinDate ? new Date(body.joinDate) : null,
      status:       body.status  || 'active',
      notes:        body.notes?.trim()   || null,
      // Transfer support: caller may send a new departmentId
      ...(body.departmentId ? { departmentId: parseInt(body.departmentId) } : {}),
    },
    include: { department: { select: { id: true, name: true } } },
  })

  return NextResponse.json(employee)
}

/** DELETE /api/employees/[id] */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params
  await prisma.employee.delete({ where: { id: parseInt(rawId) } })
  return NextResponse.json({ ok: true })
}
