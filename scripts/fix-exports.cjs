const fs = require('fs');
let src = fs.readFileSync('src/lib/i18n.ts', 'utf8');

// Add missing exports
const footer = `
export const DICTS: Record<Locale, Record<keyof Dict, string>> = { ar: AR, en: EN }

export function t(key: keyof Dict, locale: Locale = 'en'): string {
  if (locale === 'ar') return AR[key]
  return EN[key]
}

export function translate(key: keyof Dict, locale: Locale = 'en'): string {
  return t(key, locale)
}

export function getMonthName(monthNum: number, locale: Locale = 'en'): string {
  const key = \`month_\${monthNum}\` as keyof Dict
  return t(key, locale)
}

export function getMonthNames(locale: Locale = 'en'): string[] {
  return Array.from({ length: 12 }, (_, i) => getMonthName(i + 1, locale))
}

export function hasKey(key: string): key is keyof Dict {
  return key in AR
}
`;

const idx = src.lastIndexOf('export function t');
if (idx < 0) {
  console.error('Error: could not find export function t');
  process.exit(1);
}

src = src.slice(0, idx) + footer;
fs.writeFileSync('src/lib/i18n.ts', src, 'utf8');
console.log('✓ أضفت الـ exports الناقصة (DICTS, translate, getMonthName, getMonthNames)');
