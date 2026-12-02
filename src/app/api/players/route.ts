import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
export async function GET(req: Request) {
  try {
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
  } catch (error) {
    console.error('[API ERROR] GET /api/players', error)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}
export async function POST(req: Request) {
  try {
    const body = await req.json()
    if (!body.name?.trim()) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 })
    }
    // Unique-phone guard: return a friendly 409 instead of an unhandled P2002.
    if (body.phone?.trim()) {
      const existing = await prisma.player.findUnique({
        where: { phone: body.phone.trim() },
      })
      if (existing) {
        return NextResponse.json({ error: 'Phone number already registered' }, { status: 409 })
      }
    }
    const player = await prisma.player.create({
      data: {
        name:         body.name.trim(),
        phone:        body.phone?.trim()   || null,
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
  } catch (error) {
    console.error('[API ERROR] POST /api/players', error)
    return NextResponse.json({ error: 'Failed to create player' }, { status: 500 })
  }
}
export async function PATCH(req: Request) {
  try {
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
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 })
    }
    console.error('[API ERROR] PATCH /api/players', error)
    return NextResponse.json({ error: 'Failed to update player' }, { status: 500 })
  }
}
export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  try {
    await prisma.player.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[API ERROR] DELETE /api/players', error)
    return NextResponse.json(
      { error: 'ÙØ§ ÙÙâ¦ÙÙ Ø­Ø°Ù Ø§ÙÙØ§Ø¹Ø¨ ÙÙØ¬ÙØ¯ Ø¨ÙØ§ÙØ§Øª Ùâ¦Ø±ØªØ¨Ø·Ø© Ø¨Ù' },
      { status: 409 }
    )
  }
}
