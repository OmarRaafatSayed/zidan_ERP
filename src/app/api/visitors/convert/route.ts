import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

/**
 * POST /api/visitors/convert
 *
 * Atomic transaction:
 *   1. Guard: reject if visitor already converted
 *   2. Upsert player (match by phone, or create new)
 *   3. Create subscription linked to that player + visitor
 *   4. Mark visitor.converted = true  &  set visitor.playerId link via subscription
 *
 * Body:
 *   visitorId    number   required
 *   name         string   required
 *   phone        string?
 *   branchId     number   required
 *   ageGroupKey  string?
 *   trainingType string?
 *   amount       number   required
 *   duration     number   days (default 30)
 *   notes        string?
 */
export async function POST(req: Request) {
  try {
    const body = await req.json()

    const visitorId    = body.visitorId    ? parseInt(body.visitorId)    : null
    const branchId     = body.branchId     ? parseInt(body.branchId)     : null
    const amount       = body.amount       ? parseFloat(body.amount)     : null
    const durationDays = body.duration     ? parseInt(body.duration)     : 30
    const name         = body.name?.trim() ?? ''
    const phone        = body.phone?.trim() || null

    // ââââ Validation ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
    if (!visitorId) return NextResponse.json({ error: 'visitorId is required' },  { status: 400 })
    if (!branchId)  return NextResponse.json({ error: 'branchId is required' },   { status: 400 })
    if (!name)      return NextResponse.json({ error: 'name is required' },        { status: 400 })
    if (amount === null || isNaN(amount)) {
      return NextResponse.json({ error: 'amount is required' }, { status: 400 })
    }

    // ââââ Guard: already converted? ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
    const visitor = await prisma.visitor.findUnique({ where: { id: visitorId } })
    if (!visitor) return NextResponse.json({ error: 'Visitor not found' }, { status: 404 })
    if (visitor.converted) {
      return NextResponse.json({ error: 'Visitor already converted' }, { status: 409 })
    }

    // ââââ Compute subscription dates ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
    const startDate = new Date()
    const endDate   = new Date(startDate)
    endDate.setDate(endDate.getDate() + durationDays)

    // ââââ Atomic transaction ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
    const result = await prisma.$transaction(async (tx) => {
      // 1. Upsert player: if phone exists, use that player; otherwise create new
      let player: { id: number }

      if (phone) {
        const existing = await tx.player.findUnique({ where: { phone } })
        if (existing) {
          player = existing
        } else {
          player = await tx.player.create({
            data: {
              name,
              phone,
              branchId:     branchId ?? undefined,
              ageGroup:     body.ageGroupKey   || null,
              trainingType: body.trainingType  || null,
            },
          })
        }
      } else {
        // No phone ââ always create a new player (can't de-dup without phone)
        player = await tx.player.create({
          data: {
            name,
            phone:        null,
            branchId:     branchId ?? undefined,
            ageGroup:     body.ageGroupKey   || null,
            trainingType: body.trainingType  || null,
          },
        })
      }

      // 2. Create subscription (linked to both player and visitor)
      const subscription = await tx.subscription.create({
        data: {
          playerId:     player.id,
          branchId,
          visitorId,
          ageGroupKey:  body.ageGroupKey   || null,
          trainingType: body.trainingType  || null,
          amount,
          startDate,
          endDate,
          sessionType:  body.sessionType   || null,
          status:       'active',
          notes:        body.notes?.trim() || null,
        },
        include: { player: true, branch: true },
      })

      // 3. Mark visitor as converted
      await tx.visitor.update({
        where: { id: visitorId },
        data:  { converted: true },
      })

      return { player, subscription }
    })

    return NextResponse.json(result, { status: 201 })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2003') {
        return NextResponse.json({ error: 'Branch or player not found' }, { status: 404 })
      }
      if (err.code === 'P2002') {
        return NextResponse.json({ error: 'Duplicate subscription for this visitor' }, { status: 409 })
      }
    }
    console.error('[API ERROR] POST /api/visitors/convert', err)
    return NextResponse.json({ error: 'Failed to convert visitor' }, { status: 500 })
  }
}
