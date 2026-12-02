import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const branchId = searchParams.get('branchId')
    const status   = searchParams.get('status')
    const subs = await prisma.subscription.findMany({
      where: {
        ...(branchId ? { branchId: parseInt(branchId) } : {}),
        ...(status   ? { status }                        : {}),
      },
      include: { player: true, branch: true, visitor: true },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(subs)
  } catch (err) {
    console.error('[API ERROR] GET /api/subscriptions', err)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()

    if (!body.playerId)   return NextResponse.json({ error: 'playerId is required' },   { status: 400 })
    if (!body.branchId)   return NextResponse.json({ error: 'branchId is required' },   { status: 400 })
    if (!body.amount)     return NextResponse.json({ error: 'amount is required' },     { status: 400 })
    if (!body.startDate)  return NextResponse.json({ error: 'startDate is required' },  { status: 400 })
    if (!body.endDate)    return NextResponse.json({ error: 'endDate is required' },    { status: 400 })

    if (body.visitorId) {
      await prisma.visitor.update({
        where: { id: body.visitorId },
        data:  { converted: true },
      })
    }

    const sub = await prisma.subscription.create({
      data: {
        playerId:    parseInt(body.playerId),
        branchId:    parseInt(body.branchId),
        visitorId:   body.visitorId ?? null,
        ageGroupKey: body.ageGroupKey || null,
        trainingType: body.trainingType || null,
        amount:      parseFloat(body.amount),
        startDate:   new Date(body.startDate),
        endDate:     new Date(body.endDate),
        sessionType: body.sessionType || null,
        status:      'active',
        notes:       body.notes || null,
      },
      include: { player: true, branch: true },
    })
    return NextResponse.json(sub, { status: 201 })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2003') {
        return NextResponse.json({ error: 'Player or branch not found' }, { status: 404 })
      }
    }
    console.error('[API ERROR] POST /api/subscriptions', err)
    return NextResponse.json({ error: 'Failed to create subscription' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const body = await req.json()
    const sub = await prisma.subscription.update({
      where: { id: parseInt(id) },
      data: {
        ...(body.amount      !== undefined ? { amount:      parseFloat(body.amount) }   : {}),
        ...(body.startDate   !== undefined ? { startDate:   new Date(body.startDate) }  : {}),
        ...(body.endDate     !== undefined ? { endDate:     new Date(body.endDate) }    : {}),
        ...(body.sessionType !== undefined ? { sessionType: body.sessionType || null }  : {}),
        ...(body.ageGroupKey !== undefined ? { ageGroupKey: body.ageGroupKey || null }  : {}),
      ...(body.trainingType !== undefined ? { trainingType: body.trainingType || null } : {}),
        ...(body.branchId    !== undefined ? { branchId:    parseInt(body.branchId) }   : {}),
        ...(body.status      !== undefined ? { status:      body.status }               : {}),
        ...(body.notes       !== undefined ? { notes:       body.notes || null }        : {}),
      },
      include: { player: true, branch: true },
    })
    return NextResponse.json(sub)
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 })
    }
    console.error('[API ERROR] PATCH /api/subscriptions', err)
    return NextResponse.json({ error: 'Failed to update subscription' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    await prisma.subscription.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return NextResponse.json({ error: 'Subscription not found' }, { status: 404 })
    }
    console.error('[API ERROR] DELETE /api/subscriptions', err)
    return NextResponse.json({ error: 'Failed to delete subscription' }, { status: 500 })
  }
}
