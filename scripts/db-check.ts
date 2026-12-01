import { PrismaClient } from '@prisma/client'
const p = new PrismaClient()
async function main() {
  const branches = await p.branch.count()
  const ageGroups = await p.ageGroupConfig.count()
  const players = await p.player.count()
  const admins = await p.admin.count()
  console.log('branches:', branches, '| ageGroups:', ageGroups, '| players:', players, '| admins:', admins)
  await p.$disconnect()
}
main().catch(e => { console.error(e); process.exit(1) })
