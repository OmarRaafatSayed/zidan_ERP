/**
 * GET  /api/pricing-config
 *   Returns all (ageGroup × trainingType) pricing rows for the current
 *   age groups, plus the age group list itself.
 *   Missing combinations return price 0.
 *
 * PUT  /api/pricing-config
 *   Body: { rows: { ageGroup, trainingType, price }[] }
 *   Upserts each combination. Super-admin only (enforced client-side).
 */
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const TRAINING_TYPES = ['fitness', 'football', 'pro'] as const
export type TrainingType = typeof TRAINING_TYPES[number]

export interface PricingRow {
  ageGroup:     string
  trainingType: TrainingType
  price:        number
}

export interface AgeGroupOption {
  id:      number
  key:     string
  label:   string
  labelEn: string
  order:   number
}

/** Seed default age groups if none exist */
async function ensureAgeGroups(): Promise<AgeGroupOption[]> {
  const existing = await prisma.ageGroupConfig.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
  })
  if (existing.length > 0) return existing

  await prisma.ageGroupConfig.createMany({
    data: [
      { key: 'junior', label: 'ناشئين', labelEn: 'Juniors', order: 0 },
      { key: 'senior', label: 'كبار',   labelEn: 'Seniors', order: 1 },
    ],
  })
  return prisma.ageGroupConfig.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
  })
}

/** Build the full matrix, filling missing DB rows with 0 */
function buildMatrix(
  ageGroups: AgeGroupOption[],
  rows: { ageGroup: string; trainingType: string; price: number }[]
): PricingRow[] {
  const map = new Map(rows.map(r => [`${r.ageGroup}:${r.trainingType}`, r.price]))
  const result: PricingRow[] = []
  for (const ag of ageGroups) {
    for (const tt of TRAINING_TYPES) {
      result.push({
        ageGroup: ag.key,
        trainingType: tt,
        price: map.get(`${ag.key}:${tt}`) ?? 0,
      })
    }
  }
  return result
}

export async function GET() {
  const ageGroups = await ensureAgeGroups()
  const rows = await prisma.pricingConfig.findMany()
  return NextResponse.json({
    ageGroups,
    pricing: buildMatrix(ageGroups, rows),
  })
}

export async function PUT(req: Request) {
  try {
    const { rows } = await req.json() as { rows: PricingRow[] }
    if (!Array.isArray(rows)) {
      return NextResponse.json({ error: 'rows array required' }, { status: 400 })
    }

    // Fetch valid age group keys from DB
    const validGroups = await prisma.ageGroupConfig.findMany({ select: { key: true } })
    const validKeys = new Set(validGroups.map(g => g.key))

    const ops = rows
      .filter(r =>
        validKeys.has(r.ageGroup) &&
        (TRAINING_TYPES as readonly string[]).includes(r.trainingType)
      )
      .map(r =>
        prisma.pricingConfig.upsert({
          where: { ageGroup_trainingType: { ageGroup: r.ageGroup, trainingType: r.trainingType } },
          create: { ageGroup: r.ageGroup, trainingType: r.trainingType, price: Number(r.price) },
          update: { price: Number(r.price) },
        })
      )

    await prisma.$transaction(ops)
    const updated = await prisma.pricingConfig.findMany()
    const ageGroups = await prisma.ageGroupConfig.findMany({
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
    })
    return NextResponse.json({ ok: true, ageGroups, pricing: buildMatrix(ageGroups, updated) })
  } catch (err) {
    console.error('PUT /api/pricing-config error:', err)
    return NextResponse.json({ error: 'Failed to save pricing' }, { status: 500 })
  }
}
