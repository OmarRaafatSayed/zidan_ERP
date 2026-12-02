const fs = require('fs');
const path = require('path');

// Strong mojibake cleanup - handles latin1-encoded UTF-8
function fixMojibake(text) {
  return text.replace(/[\u00C0-\u00FF]+/g, (match) => {
    try {
      const bytes = [];
      for (const ch of match) {
        const cp = ch.codePointAt(0);
        if (cp > 0xFF) return match; // Can't decode
        bytes.push(cp);
      }
      const decoded = Buffer.from(bytes).toString('utf8');
      
      // Validate: should contain Arabic or proper punctuation
      if (/[\u0600-\u06FF\u2013-\u201D\u2022\u2026]/.test(decoded) &&
          !/[\uFFFD\u0080-\u009F]/.test(decoded)) {
        return decoded;
      }
    } catch (e) {}
    return match;
  });
}

// Target high-mojibake files
const targets = [
  'src/app/page.tsx',
  'src/app/visitors/page.tsx',
  'src/app/departments/page.tsx',
  'src/app/players/page.tsx',
  'src/app/report/page.tsx',
  'src/app/finance/page.tsx',
  'src/app/subscriptions/page.tsx',
  'src/app/settings/page.tsx',
  'src/lib/reportMetrics.ts',
  'src/lib/targetMetrics.ts'
];

let total = 0;
for (const f of targets) {
  if (!fs.existsSync(f)) continue;
  
  const original = fs.readFileSync(f, 'utf8');
  const mojiBefore = (original.match(/[\u00C0-\u00FF]/g) || []).length;
  
  if (mojiBefore === 0) continue;
  
  const fixed = fixMojibake(original);
  const mojiAfter = (fixed.match(/[\u00C0-\u00FF]/g) || []).length;
  
  if (fixed !== original) {
    fs.writeFileSync(f, fixed, 'utf8');
    const reduction = mojiBefore - mojiAfter;
    console.log(`✓ ${f}: ${mojiBefore} → ${mojiAfter} (-${reduction})`);
    total += reduction;
  }
}

console.log(`\n✓ Total cleaned: ${total} mojibake chars`);
