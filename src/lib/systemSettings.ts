/**
 * System Settings ââ shared types and localStorage persistence helpers.
 *
 * These settings are UI/behaviour preferences stored locally.
 * Any that need to survive across devices should be synced to the DB
 * via /api/settings (not yet wired ââ see note at bottom of file).
 */

export interface SystemSettings {
  // Academy & Branches
  academyName:       string
  currency:          string   // e.g. 'Ø¬.Ùâ¦' or 'EGP'
  contactPhone:      string
  contactEmail:      string
  contactAddress:    string

  // Subscriptions & Attendance
  defaultSubDays:    number   // default subscription duration in days
  expiryWarnDays:    number   // show warning N days before expiry
  graceDays:         number   // days after expiry still considered active
  enableQR:          boolean
  enableReferral:    boolean

  // Finance
  monthlyTarget:     number   // default monthly revenue target (EGP)

  // System
  appVersion:        string
}

export const DEFAULT_SETTINGS: SystemSettings = {
  academyName:    'Ø£ÙØ§Ø¯ÙÙâ¦ÙØ© Ø²ÙØ¯Ø§Ù',
  currency:       'Ø¬.Ùâ¦',
  contactPhone:   '',
  contactEmail:   '',
  contactAddress: '',

  defaultSubDays:  30,
  expiryWarnDays:  7,
  graceDays:       3,
  enableQR:        true,
  enableReferral:  true,

  monthlyTarget:   0,

  appVersion: '1.0.0',
}

const STORAGE_KEY = 'erp-system-settings'

export function loadSettings(): SystemSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } as SystemSettings
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(s: SystemSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch {}
}

export function resetSettings(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {}
}

/*
 * NOTE ââ Production wiring needed:
 * These settings are currently localStorage-only.
 * To persist across devices / multiple admins, create:
 *   - Prisma model: SystemConfig { key String @id; value String }
 *   - API route: GET/PUT /api/system-config
 * Then replace loadSettings() / saveSettings() with API calls.
 */
