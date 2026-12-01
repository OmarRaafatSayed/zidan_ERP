import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const coach = await prisma.coach.update({
      where: { id: parseInt(id) },
      data: {
        name: body.name,
        phone: body.phone,
        baseSalary: parseFloat(body.baseSalary),
        bonusRate: body.bonusRate ? parseFloat(body.bonusRate) / 100 : 0,
      },
    })
    return NextResponse.json(coach)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({ error: 'Coach not found' }, { status: 404 })
    }
    console.error('[API ERROR] PUT /api/coaches/[id]', error)
    return NextResponse.json({ error: 'Failed to update coach' }, { status: 500 })
  }
}
export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await prisma.coach.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return NextResponse.json({ error: 'Coach not found' }, { status: 404 })
      }
      if (error.code === 'P2003') {
        return NextResponse.json({ error: 'Cannot delete coach with salary records' }, { status: 409 })
      }
    }
    console.error('[API ERROR] DELETE /api/coaches/[id]', error)
    return NextResponse.json({ error: 'Failed to delete coach' }, { status: 500 })
  }
}
