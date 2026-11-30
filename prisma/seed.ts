/**
 * Prisma Seed — Production Setup + Initial Super Admin + Default Departments
 * لتشغيله:  npx prisma db seed
 */
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const DEFAULT_DEPARTMENTS = [
  { name: 'إدارة المبيعات',   code: 'SALES',    description: 'فريق المبيعات وخدمة العملاء' },
  { name: 'التسويق',          code: 'MKT',      description: 'الحملات التسويقية والإعلانات' },
  { name: 'الإدارة الفنية',   code: 'TECH',     description: 'الإدارة الفنية والتدريب' },
  { name: 'الحسابات',         code: 'ACC',      description: 'المحاسبة والشؤون المالية' },
  { name: 'الموارد البشرية',   code: 'HR',       description: 'شؤون الموظفين والتوظيف' },
  { name: 'خدمة العملاء',     code: 'CS',       description: 'دعم وخدمة الأعضاء' },
]

async function main() {
  console.log('✅ Database is clean and ready for real data.')

  // ── Super Admin ─────────────────────────────────────────────
  const existingAdmin = await prisma.admin.findUnique({ where: { username: 'admin' } })
  if (!existingAdmin) {
    await prisma.admin.create({
      data: {
        username: 'admin',
        password: 'admin123',
        displayName: 'المسؤول الرئيسي',
        role: 'super_admin',
        allowedTabs: JSON.stringify([]),
        isActive: true,
      },
    })
    console.log('✅ Initial Super Admin created  (admin / admin123)')
  } else {
    console.log('ℹ️  Super Admin already exists.')
  }

  // ── Default Departments ─────────────────────────────────────
  for (const dept of DEFAULT_DEPARTMENTS) {
    const existing = await prisma.department.findUnique({ where: { code: dept.code } })
    if (!existing) {
      await prisma.department.create({ data: dept })
      console.log(`✅ Department seeded: ${dept.name}`)
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
