import type { LucideIcon } from 'lucide-react'
import {
  LayoutDashboard, ScanLine, Users, ClipboardList,
  PersonStanding, Wallet, FileBarChart2,
  Building2, Settings, Layers, UserRound,
} from 'lucide-react'
import type { Dict } from './i18n'

/**
 * SYSTEM TAB REGISTRY ââ Single Source of Truth
 *
 * Every tab/route in the system is defined here exactly once.
 * Used by: Sidebar, BottomNav, Settings permission UI, route guards.
 *
 * To add a tab: add one entry here ââ navigation + permissions update automatically.
 */

export interface SystemTab {
  key: string              // unique permission key
  labelKey: keyof Dict     // i18n key for full label
  shortKey: keyof Dict     // i18n key for bottom-nav short label
  groupKey: keyof Dict     // i18n key for nav group heading
  Icon: LucideIcon
  href: string
}

export const SYSTEM_TABS: SystemTab[] = [
  // ââââ Ø§ÙØ±Ø¦ÙØ³Ù / Main ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  {
    key: 'home',   labelKey: 'tab_home',   shortKey: 'tab_home_short',
    groupKey: 'nav_group_main',   Icon: LayoutDashboard, href: '/',
  },
  {
    key: 'report', labelKey: 'tab_report', shortKey: 'tab_report_short',
    groupKey: 'nav_group_main',   Icon: FileBarChart2,   href: '/report',
  },

  // ââââ Ø§ÙØ£Ø¹Ø¶Ø§Ø¡ / Members ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  {
    key: 'departments',   labelKey: 'tab_departments',   shortKey: 'tab_departments_short',
    groupKey: 'nav_group_members', Icon: Layers,         href: '/departments',
  },
  {
    key: 'players',       labelKey: 'tab_players',       shortKey: 'tab_players_short',
    groupKey: 'nav_group_members', Icon: UserRound,      href: '/players',
  },
  {
    key: 'subscriptions', labelKey: 'tab_subscriptions', shortKey: 'tab_subscriptions_short',
    groupKey: 'nav_group_members', Icon: ClipboardList,  href: '/subscriptions',
  },
  {
    key: 'checkin',       labelKey: 'tab_checkin',       shortKey: 'tab_checkin_short',
    groupKey: 'nav_group_members', Icon: ScanLine,       href: '/checkin',
  },
  {
    key: 'visitors',      labelKey: 'tab_visitors',      shortKey: 'tab_visitors_short',
    groupKey: 'nav_group_members', Icon: Users,          href: '/visitors',
  },

  // ââââ Ø§ÙØ¥Ø¯Ø§Ø±Ø© / Management ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  {
    key: 'coaches',  labelKey: 'tab_coaches',  shortKey: 'tab_coaches_short',
    groupKey: 'nav_group_mgmt', Icon: PersonStanding, href: '/coaches',
  },
  {
    key: 'finance',  labelKey: 'tab_finance',  shortKey: 'tab_finance_short',
    groupKey: 'nav_group_mgmt', Icon: Wallet,         href: '/finance',
  },
  {
    key: 'branches', labelKey: 'tab_branches', shortKey: 'tab_branches_short',
    groupKey: 'nav_group_mgmt', Icon: Building2,      href: '/branches',
  },

  // ââââ Ø§ÙÙØ¸Ø§Ùâ¦ / System ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
  {
    key: 'settings', labelKey: 'tab_settings', shortKey: 'tab_settings_short',
    groupKey: 'nav_group_system', Icon: Settings,     href: '/settings',
  },
]

export function getTabByKey(key: string): SystemTab | undefined {
  return SYSTEM_TABS.find(t => t.key === key)
}

export function getTabByHref(href: string): SystemTab | undefined {
  return SYSTEM_TABS.find(t => t.href === href)
}

/** Group tabs by groupKey ââ returns ordered unique groups */
export function getGroupedTabs(): Array<{ groupKey: string; tabs: SystemTab[] }> {
  const groups = new Map<string, SystemTab[]>()
  SYSTEM_TABS.forEach(tab => {
    if (!groups.has(tab.groupKey)) groups.set(tab.groupKey, [])
    groups.get(tab.groupKey)!.push(tab)
  })
  return Array.from(groups.entries()).map(([groupKey, tabs]) => ({ groupKey, tabs }))
}

export function getAllTabKeys(): string[] {
  return SYSTEM_TABS.map(t => t.key)
}
