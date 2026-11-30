import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q        = searchParams.get('q') || ''
  const branchId = searchParams.get('branchId')   // optional branch filter
  const take     = searchParams.get('take') ? parseInt(searchParams.get('take')!) : 20

  /*
   * When branchId is provided we return only players who have an active
   * subscription in that branch, so the autocomplete list stays relevant
   * to the selected branch context.
   */
  const players = await prisma.player.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { name:  { contains: q } },
              { phone: { contains: q } },
            ],
          }
        : {}),
      ...(branchId
        ? {
            subscriptions: {
              some: { branchId: parseInt(branchId) },
            },
          }
        : {}),
    },
    include: {
      branch: true,
      subscriptions: {
        include: { branch: true },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
    orderBy: { createdAt: 'desc' },
    take,
  })
  return NextResponse.json(players)
}

export async function POST(req: Request) {
  const body = await req.json()
  const player = await prisma.player.create({
    data: {
      name:         body.name,
      phone:        body.phone   || null,
      email:        body.email   || null,
      birthDate:    body.birthDate ? new Date(body.birthDate) : null,
      notes:        body.notes   || null,
      branchId:     body.branchId     ? parseInt(body.branchId)  : null,
      ageGroup:     body.ageGroup     || null,
      trainingType: body.trainingType || null,
    },
    include: { branch: true },
  })
  return NextResponse.json(player, { status: 201 })
}

export async function PATCH(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  const body = await req.json()
  const player = await prisma.player.update({
    where: { id: parseInt(id) },
    data: {
      ...(body.name         !== undefined ? { name: body.name }                               : {}),
      ...(body.phone        !== undefined ? { phone: body.phone || null }                     : {}),
      ...(body.email        !== undefined ? { email: body.email || null }                     : {}),
      ...(body.birthDate    !== undefined ? { birthDate: body.birthDate ? new Date(body.birthDate) : null } : {}),
      ...(body.notes        !== undefined ? { notes: body.notes || null }                     : {}),
      ...(body.branchId     !== undefined ? { branchId: body.branchId ? parseInt(body.branchId) : null }   : {}),
      ...(body.ageGroup     !== undefined ? { ageGroup: body.ageGroup || null }               : {}),
      ...(body.trainingType !== undefined ? { trainingType: body.trainingType || null }       : {}),
    },
    include: { branch: true },
  })
  return NextResponse.json(player)
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  try {
    await prisma.player.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: 'لا يمكن حذف اللاعب لوجود بيانات مرتبطة به' },
      { status: 409 }
    )
  }
}
