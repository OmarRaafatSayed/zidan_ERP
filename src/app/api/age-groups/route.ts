import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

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

/** Turn any label into a valid unique slug.
 *  Arabic-only labels get a timestamp suffix so the key is always ASCII. */
function toSlug(raw: string): string {
  const ascii = raw.trim().toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
  return ascii || `ag_${Date.now()}`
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

    if (!label) {
      return NextResponse.json({ error: 'label is required' }, { status: 400 })
    }

    // key may come from client (auto-generated from label) or we generate it here
    let slug = toSlug(key || label)

    // If the slug already exists, append timestamp to guarantee uniqueness
    const existing = await prisma.ageGroupConfig.findUnique({ where: { key: slug } })
    if (existing) slug = `${slug}_${Date.now()}`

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

    await prisma.pricingConfig.deleteMany({ where: { ageGroup: group.key } })
    await prisma.ageGroupConfig.delete({ where: { id } })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/age-groups error:', err)
    return NextResponse.json({ error: 'Failed to delete age group' }, { status: 500 })
  }
}
