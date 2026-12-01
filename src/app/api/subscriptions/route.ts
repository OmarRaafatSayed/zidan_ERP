import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: Request) {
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
}

export async function POST(req: Request) {
  const body = await req.json()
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
}

// ── PATCH /api/subscriptions?id=X — edit amount, dates, sessionType, status
export async function PATCH(req: Request) {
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
      ...(body.branchId    !== undefined ? { branchId:    parseInt(body.branchId) }   : {}),
      ...(body.status      !== undefined ? { status:      body.status }               : {}),
      ...(body.notes       !== undefined ? { notes:       body.notes || null }        : {}),
    },
    include: { player: true, branch: true },
  })
  return NextResponse.json(sub)
}

// ── DELETE /api/subscriptions?id=X
export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
  await prisma.subscription.delete({ where: { id: parseInt(id) } })
  return NextResponse.json({ ok: true })
}
