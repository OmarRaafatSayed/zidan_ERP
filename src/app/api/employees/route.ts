import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
/** GET /api/employees?departmentId=&q= */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const q            = searchParams.get('q') || ''
    const departmentId = searchParams.get('departmentId')
    const employees = await prisma.employee.findMany({
      where: {
        ...(departmentId ? { departmentId: parseInt(departmentId) } : {}),
        ...(q
          ? {
              OR: [
                { name:     { contains: q } },
                { jobTitle: { contains: q } },
              ],
            }
          : {}),
      },
      include: { department: { select: { id: true, name: true } } },
      orderBy: { name: 'asc' },
    })
    return NextResponse.json(employees)
  } catch (error) {
    console.error('[API ERROR] GET /api/employees', error)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}
/** POST /api/employees ââ add an employee to a department */
export async function POST(req: Request) {
  try {
    const body = await req.json()
    if (!body.name?.trim())       return NextResponse.json({ error: 'name is required' },         { status: 400 })
    if (!body.jobTitle?.trim())   return NextResponse.json({ error: 'jobTitle is required' },     { status: 400 })
    if (!body.departmentId)       return NextResponse.json({ error: 'departmentId is required' }, { status: 400 })
    const employee = await prisma.employee.create({
      data: {
        name:         body.name.trim(),
        jobTitle:     body.jobTitle.trim(),
        phone:        body.phone?.trim()    || null,
        email:        body.email?.trim()    || null,
        salary:       parseFloat(body.salary) || 0,
        joinDate:     body.joinDate ? new Date(body.joinDate) : null,
        status:       body.status  || 'active',
        notes:        body.notes?.trim()   || null,
        departmentId: parseInt(body.departmentId),
      },
      include: { department: { select: { id: true, name: true } } },
    })
    return NextResponse.json(employee, { status: 201 })
  } catch (error) {
    console.error('[API ERROR] POST /api/employees', error)
    return NextResponse.json({ error: 'Failed to create employee' }, { status: 500 })
  }
}
