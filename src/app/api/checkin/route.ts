import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const date     = searchParams.get('date')
    const branchId = searchParams.get('branchId')

    const startOfDay = date ? new Date(date) : new Date()
    startOfDay.setHours(0, 0, 0, 0)
    const endOfDay = new Date(startOfDay)
    endOfDay.setHours(23, 59, 59, 999)

    const checkIns = await prisma.checkIn.findMany({
      where: {
        checkInAt: { gte: startOfDay, lte: endOfDay },
        ...(branchId ? { branchId: parseInt(branchId) } : {}),
      },
      include: { player: true, branch: true },
      orderBy: { checkInAt: 'desc' },
    })
    return NextResponse.json(checkIns)
  } catch (err) {
    console.error('[API ERROR] GET /api/checkin', err)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    if (!body.branchId) {
      return NextResponse.json({ error: 'branchId is required' }, { status: 400 })
    }
    const branchId = parseInt(body.branchId)
    if (isNaN(branchId)) {
      return NextResponse.json({ error: 'branchId must be a number' }, { status: 400 })
    }

    // Verify branch exists
    const branch = await prisma.branch.findUnique({ where: { id: branchId } })
    if (!branch) {
      return NextResponse.json({ error: 'Branch not found' }, { status: 404 })
    }

    let player = null

    /* 1. Direct pick by ID */
    if (body.playerId) {
      player = await prisma.player.findUnique({ where: { id: body.playerId } })
    }
    /* 2. Lookup by phone */
    if (!player && body.phone) {
      player = await prisma.player.findUnique({ where: { phone: body.phone } })
    }
    /* 3. Lookup by name fragment */
    if (!player && body.name) {
      player = await prisma.player.findFirst({
        where: { name: { contains: body.name } },
      })
    }
    /* 4. Create on-the-fly (walk-in) */
    if (!player) {
      if (!body.name && !body.phone) {
        return NextResponse.json({ error: 'name or phone required to identify player' }, { status: 400 })
      }
      player = await prisma.player.create({
        data: {
          name:  body.name  || 'Ø²Ø§Ø¦Ø±',
          phone: body.phone || null,
        },
      })
    }

    const checkIn = await prisma.checkIn.create({
      data: {
        playerId: player.id,
        branchId,
        notes:    body.notes || null,
      },
      include: { player: true, branch: true },
    })

    return NextResponse.json(checkIn, { status: 201 })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
      return NextResponse.json({ error: 'Branch or player not found' }, { status: 404 })
    }
    console.error('[API ERROR] POST /api/checkin', err)
    return NextResponse.json({ error: 'Failed to create check-in' }, { status: 500 })
  }
}
