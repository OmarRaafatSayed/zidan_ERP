import type { Admin } from './AuthContext'
import type { SystemTab } from './tabRegistry'
import { SYSTEM_TABS } from './tabRegistry'

export function isSuperAdmin(admin: Admin | null): boolean {
  return admin?.role === 'super_admin'
}

export function canAccessTab(admin: Admin | null, tabKey: string): boolean {
  if (!admin || !admin.isActive) return false
  if (isSuperAdmin(admin)) return true
  return admin.allowedTabs.includes(tabKey)
}

export function canAccessRoute(admin: Admin | null, href: string): boolean {
  if (!admin || !admin.isActive) return false
  if (isSuperAdmin(admin)) return true
  const tab = SYSTEM_TABS.find(t => t.href === href)
  // Routes not in the registry are unguarded (Next.js internals, _not-found, etc.)
  if (!tab) return true
  return admin.allowedTabs.includes(tab.key)
}

export function getVisibleTabs(admin: Admin | null): SystemTab[] {
  if (!admin || !admin.isActive) return []
  if (isSuperAdmin(admin)) return SYSTEM_TABS
  return SYSTEM_TABS.filter(tab => admin.allowedTabs.includes(tab.key))
}

export function getGroupedVisibleTabs(
  admin: Admin | null
): Array<{ groupKey: string; tabs: SystemTab[] }> {
  const visible = getVisibleTabs(admin)
  const groups = new Map<string, SystemTab[]>()
  visible.forEach(tab => {
    if (!groups.has(tab.groupKey)) groups.set(tab.groupKey, [])
    groups.get(tab.groupKey)!.push(tab)
  })
  return Array.from(groups.entries()).map(([groupKey, tabs]) => ({ groupKey, tabs }))
}
