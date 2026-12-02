import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/** Seed defaults if the table is empty */
async function ensureDefaults() {
  const count = await prisma.ageGroupConfig.count()
  if (count === 0) {
    await prisma.ageGroupConfig.createMany({
      data: [
        { key: 'junior', label: 'ÙØ§Ø´Ø¦ÙÙ', labelEn: 'Juniors', order: 0 },
        { key: 'senior', label: 'ÙØ¨Ø§Ø±',   labelEn: 'Seniors', order: 1 },
      ],
    })
  }
}

/** Turn any string into a valid ASCII slug. Falls back to timestamp. */
function toSlug(raw: string): string {
  const ascii = raw.trim().toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
  return ascii || `ag_${Date.now()}`
}

export async function GET() {
  try {
    await ensureDefaults()
    const groups = await prisma.ageGroupConfig.findMany({
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
    })
    return NextResponse.json(groups)
  } catch (err) {
    console.error('[API ERROR] GET /api/age-groups', err)
    return NextResponse.json([]) // graceful fallback ââ render empty state
  }
}

export async function POST(req: Request) {
  try {
    const { key, label, labelEn, order } = await req.json() as {
      key?: string; label?: string; labelEn?: string; order?: number
    }
    if (!label) {
      return NextResponse.json({ error: 'label is required' }, { status: 400 })
    }

    // Generate slug from English name if provided, otherwise from Arabic label
    let slug = toSlug(key || labelEn || label)

    // Guarantee uniqueness
    const existing = await prisma.ageGroupConfig.findUnique({ where: { key: slug } })
    if (existing) slug = `${slug}_${Date.now()}`

    const maxOrder = await prisma.ageGroupConfig.aggregate({ _max: { order: true } })
    const nextOrder = (maxOrder._max.order ?? -1) + 1

    const created = await prisma.ageGroupConfig.create({
      data: {
        key:     slug,
        label:   label.trim(),
        labelEn: (labelEn || '').trim(),
        order:   order ?? nextOrder,
      },
    })
    return NextResponse.json(created, { status: 201 })
  } catch (err) {
    console.error('[API ERROR] POST /api/age-groups', err)
    return NextResponse.json({ error: 'Failed to create age group' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, label, labelEn, order } = await req.json() as {
      id?: number; label?: string; labelEn?: string; order?: number
    }
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

    const data: { label?: string; labelEn?: string; order?: number } = {}
    if (label   !== undefined) data.label   = label.trim()
    if (labelEn !== undefined) data.labelEn = labelEn.trim()
    if (order   !== undefined) data.order   = order

    const updated = await prisma.ageGroupConfig.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (err) {
    console.error('[API ERROR] PATCH /api/age-groups', err)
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
    console.error('[API ERROR] DELETE /api/age-groups', err)
    return NextResponse.json({ error: 'Failed to delete age group' }, { status: 500 })
  }
}
