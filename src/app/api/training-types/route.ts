import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

function toSlug(raw: string): string {
  const ascii = raw.trim().toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
  return ascii || `tt_${Date.now()}`
}

async function ensureDefaults() {
  const count = await prisma.trainingTypeConfig.count()
  if (count === 0) {
    await prisma.trainingTypeConfig.createMany({
      data: [
        { key: 'fitness',  label: 'ÙØªÙØ³',    icon: 'ðï¸', order: 0 },
        { key: 'football', label: 'ÙÙØ±Ø©',    icon: 'â½',  order: 1 },
        { key: 'pro',      label: 'Ø§Ø­ØªØ±Ø§ÙÙ', icon: 'ð', order: 2 },
      ],
    })
  }
}

export async function GET() {
  try {
    await ensureDefaults()
    const types = await prisma.trainingTypeConfig.findMany({
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
    })
    return NextResponse.json(types)
  } catch (err) {
    console.error('[API ERROR] GET /api/training-types', err)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}

export async function POST(req: Request) {
  try {
    const { label, icon, order } = await req.json() as {
      label?: string; icon?: string; order?: number
    }
    if (!label?.trim()) {
      return NextResponse.json({ error: 'label is required' }, { status: 400 })
    }

    let slug = toSlug(label)
    const existing = await prisma.trainingTypeConfig.findUnique({ where: { key: slug } })
    if (existing) slug = `${slug}_${Date.now()}`

    const maxOrder = await prisma.trainingTypeConfig.aggregate({ _max: { order: true } })
    const nextOrder = (maxOrder._max.order ?? -1) + 1

    const created = await prisma.trainingTypeConfig.create({
      data: {
        key:   slug,
        label: label.trim(),
        icon:  icon?.trim() || 'ðï¸',
        order: order ?? nextOrder,
      },
    })
    return NextResponse.json(created, { status: 201 })
  } catch (err) {
    console.error('[API ERROR] POST /api/training-types', err)
    return NextResponse.json({ error: 'Failed to create training type' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, label, icon, order } = await req.json() as {
      id?: number; label?: string; icon?: string; order?: number
    }
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const data: { label?: string; icon?: string; order?: number } = {}
    if (label !== undefined) data.label = label.trim()
    if (icon  !== undefined) data.icon  = icon.trim()
    if (order !== undefined) data.order = order

    const updated = await prisma.trainingTypeConfig.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    console.error('[API ERROR] PATCH /api/training-types', err)
    return NextResponse.json({ error: 'Failed to update training type' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json() as { id?: number }
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const type = await prisma.trainingTypeConfig.findUnique({ where: { id } })
    if (!type) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Clean up PricingConfig rows that reference this key
    await prisma.pricingConfig.deleteMany({ where: { trainingType: type.key } })
    await prisma.trainingTypeConfig.delete({ where: { id } })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[API ERROR] DELETE /api/training-types', err)
    return NextResponse.json({ error: 'Failed to delete training type' }, { status: 500 })
  }
}
