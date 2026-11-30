/**
 * GET  /api/age-groups
 *   Returns all age groups sorted by order then id.
 *   If the table is empty, seeds the two default groups (junior / senior).
 *
 * POST /api/age-groups
 *   Body: { key: string; label: string; order?: number }
 *   Creates a new age group. key must be unique slug (a-z0-9_-).
 *
 * PATCH /api/age-groups
 *   Body: { id: number; label?: string; order?: number }
 *   Updates label and/or order of an existing group.
 *
 * DELETE /api/age-groups
 *   Body: { id: number }
 *   Deletes an age group. Also removes all PricingConfig rows for that key.
 */
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const SLUG_RE = /^[a-z0-9_-]+$/

/** Seed defaults if the table is empty */
async function ensureDefaults() {
  const count = await prisma.ageGroupConfig.count()
  if (count === 0) {
    await prisma.ageGroupConfig.createMany({
      data: [
        { key: 'junior', label: 'ناشئين', order: 0 },
        { key: 'senior', label: 'كبار',   order: 1 },
      ],
    })
  }
}

export async function GET() {
  await ensureDefaults()
  const groups = await prisma.ageGroupConfig.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
  })
  return NextResponse.json(groups)
}

export async function POST(req: Request) {
  try {
    const { key, label, order } = await req.json() as {
      key?: string; label?: string; order?: number
    }

    if (!key || !label) {
      return NextResponse.json({ error: 'key and label are required' }, { status: 400 })
    }
    const slug = key.trim().toLowerCase().replace(/\s+/g, '_')
    if (!SLUG_RE.test(slug)) {
      return NextResponse.json(
        { error: 'key must contain only a-z, 0-9, _ or -' },
        { status: 400 }
      )
    }

    const existing = await prisma.ageGroupConfig.findUnique({ where: { key: slug } })
    if (existing) {
      return NextResponse.json({ error: 'key already exists' }, { status: 409 })
    }

    const maxOrder = await prisma.ageGroupConfig.aggregate({ _max: { order: true } })
    const nextOrder = (maxOrder._max.order ?? -1) + 1

    const created = await prisma.ageGroupConfig.create({
      data: { key: slug, label: label.trim(), order: order ?? nextOrder },
    })
    return NextResponse.json(created, { status: 201 })
  } catch (err) {
    console.error('POST /api/age-groups error:', err)
    return NextResponse.json({ error: 'Failed to create age group' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, label, order } = await req.json() as {
      id?: number; label?: string; order?: number
    }
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const data: { label?: string; order?: number } = {}
    if (label !== undefined) data.label = label.trim()
    if (order !== undefined) data.order = order

    const updated = await prisma.ageGroupConfig.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (err) {
    console.error('PATCH /api/age-groups error:', err)
    return NextResponse.json({ error: 'Failed to update age group' }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { id } = await req.json() as { id?: number }
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const group = await prisma.ageGroupConfig.findUnique({ where: { id } })
    if (!group) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    // Remove pricing rows for this age group as well
    await prisma.pricingConfig.deleteMany({ where: { ageGroup: group.key } })
    await prisma.ageGroupConfig.delete({ where: { id } })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/age-groups error:', err)
    return NextResponse.json({ error: 'Failed to delete age group' }, { status: 500 })
  }
}
