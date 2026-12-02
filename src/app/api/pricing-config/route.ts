/**
 * GET  /api/pricing-config
 *   Returns all (ageGroup Ãââ trainingType) pricing rows for the current
 *   age groups and training types, plus both config lists.
 *   Missing combinations return price 0.
 *
 * PUT  /api/pricing-config
 *   Body: { rows: { ageGroup, trainingType, price }[] }
 *   Upserts each combination.
 */
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export interface PricingRow {
  ageGroup:     string
  trainingType: string
  price:        number
}

export interface AgeGroupOption {
  id: number; key: string; label: string; labelEn: string; order: number
}

export interface TrainingTypeOption {
  id: number; key: string; label: string; icon: string; order: number
}

async function ensureAgeGroups(): Promise<AgeGroupOption[]> {
  const existing = await prisma.ageGroupConfig.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
  })
  if (existing.length > 0) return existing
  await prisma.ageGroupConfig.createMany({
    data: [
      { key: 'junior', label: 'ÙØ§Ø´Ø¦ÙÙ', labelEn: 'Juniors', order: 0 },
      { key: 'senior', label: 'ÙØ¨Ø§Ø±',   labelEn: 'Seniors', order: 1 },
    ],
  })
  return prisma.ageGroupConfig.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] })
}

async function ensureTrainingTypes(): Promise<TrainingTypeOption[]> {
  const existing = await prisma.trainingTypeConfig.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
  })
  if (existing.length > 0) return existing
  await prisma.trainingTypeConfig.createMany({
    data: [
      { key: 'fitness',  label: 'ÙØªÙØ³',    icon: 'ðï¸', order: 0 },
      { key: 'football', label: 'ÙÙØ±Ø©',    icon: 'â½',  order: 1 },
      { key: 'pro',      label: 'Ø§Ø­ØªØ±Ø§ÙÙ', icon: 'ð', order: 2 },
    ],
  })
  return prisma.trainingTypeConfig.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] })
}

function buildMatrix(
  ageGroups: AgeGroupOption[],
  trainingTypes: TrainingTypeOption[],
  rows: { ageGroup: string; trainingType: string; price: number }[],
): PricingRow[] {
  const map = new Map(rows.map(r => [`${r.ageGroup}:${r.trainingType}`, r.price]))
  const result: PricingRow[] = []
  for (const ag of ageGroups) {
    for (const tt of trainingTypes) {
      result.push({
        ageGroup:     ag.key,
        trainingType: tt.key,
        price:        map.get(`${ag.key}:${tt.key}`) ?? 0,
      })
    }
  }
  return result
}

export async function GET() {
  try {
    const [ageGroups, trainingTypes, rows] = await Promise.all([
      ensureAgeGroups(),
      ensureTrainingTypes(),
      prisma.pricingConfig.findMany(),
    ])
    return NextResponse.json({
      ageGroups,
      trainingTypes,
      pricing: buildMatrix(ageGroups, trainingTypes, rows),
    })
  } catch (err) {
    console.error('[API ERROR] GET /api/pricing-config', err)
    return NextResponse.json({ ageGroups: [], trainingTypes: [], pricing: [] })
  }
}

export async function PUT(req: Request) {
  try {
    const { rows } = await req.json() as { rows: PricingRow[] }
    if (!Array.isArray(rows)) {
      return NextResponse.json({ error: 'rows array required' }, { status: 400 })
    }

    const [validGroups, validTTypes] = await Promise.all([
      prisma.ageGroupConfig.findMany({ select: { key: true } }),
      prisma.trainingTypeConfig.findMany({ select: { key: true } }),
    ])
    const validAG  = new Set(validGroups.map(g => g.key))
    const validTT  = new Set(validTTypes.map(t => t.key))

    const ops = rows
      .filter(r => validAG.has(r.ageGroup) && validTT.has(r.trainingType))
      .map(r =>
        prisma.pricingConfig.upsert({
          where:  { ageGroup_trainingType: { ageGroup: r.ageGroup, trainingType: r.trainingType } },
          create: { ageGroup: r.ageGroup, trainingType: r.trainingType, price: Number(r.price) },
          update: { price: Number(r.price) },
        })
      )

    await prisma.$transaction(ops)

    const [ageGroups, trainingTypes, updated] = await Promise.all([
      prisma.ageGroupConfig.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] }),
      prisma.trainingTypeConfig.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] }),
      prisma.pricingConfig.findMany(),
    ])

    return NextResponse.json({
      ok: true,
      ageGroups,
      trainingTypes,
      pricing: buildMatrix(ageGroups, trainingTypes, updated),
    })
  } catch (err) {
    console.error('[API ERROR] PUT /api/pricing-config', err)
    return NextResponse.json({ error: 'Failed to save pricing' }, { status: 500 })
  }
}
