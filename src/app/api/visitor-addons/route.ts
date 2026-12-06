import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    if (!body.visitorId || !body.name?.trim()) {
      return NextResponse.json({ error: 'visitorId and name required' }, { status: 400 })
    }
    const item = await prisma.visitorAddon.create({
      data: {
        visitorId: parseInt(body.visitorId),
        name:      body.name.trim(),
        price:     parseFloat(body.price) || 0,
        qty:       parseInt(body.qty) || 1,
      },
    })
    return NextResponse.json(item, { status: 201 })
  } catch (err) {
    console.error('[API ERROR] POST /api/visitor-addons', err)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })
    await prisma.visitorAddon.delete({ where: { id: parseInt(id) } })
    return NextResponse.json({ ok: true })
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    console.error('[API ERROR] DELETE /api/visitor-addons', err)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}
