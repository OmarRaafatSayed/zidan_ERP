const fs = require('fs');
const path = require('path');

function walk(d) {
  let r = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['node_modules', '.next', '.git', 'scripts'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) r = r.concat(walk(p));
    else if (/\.(ts|tsx|js|jsx)$/.test(e.name)) r.push(p);
  }
  return r;
}

function cleanMojibake(text) {
  // Decode latin1-encoded UTF-8 back to proper UTF-8
  const lines = text.split('\n');
  return lines.map(line => {
    if (!/[\u00C0-\u00FF\u2500-\u257F]/.test(line)) return line;
    
    // Try latin1 -> UTF-8 reversal
    try {
      const bytes = [];
      let canDecode = true;
      for (const ch of line) {
        const cp = ch.codePointAt(0);
        if (cp > 0xFF) {
          canDecode = false;
          break;
        }
        bytes.push(cp);
      }
      
      if (canDecode) {
        const decoded = Buffer.from(bytes).toString('utf8');
        // Check if decode produced valid Arabic/punctuation
        if (/[\u0600-\u06FF\u2013-\u201D\u2022\u2026]/.test(decoded) && 
            !/[\uFFFD\u0080-\u009F]/.test(decoded)) {
          return decoded;
        }
      }
    } catch (e) {}
    
    return line;
  }).join('\n');
}

const files = walk('src');
let cleaned = 0;
let totalBefore = 0;
let totalAfter = 0;

for (const f of files) {
  const original = fs.readFileSync(f, 'utf8');
  const mojiBefore = (original.match(/[\u00C0-\u00FF\u2500-\u257F]/g) || []).length;
  
  if (mojiBefore === 0) continue;
  
  const fixed = cleanMojibake(original);
  const mojiAfter = (fixed.match(/[\u00C0-\u00FF\u2500-\u257F]/g) || []).length;
  
  if (fixed !== original) {
    fs.writeFileSync(f, fixed, 'utf8');
    cleaned++;
    totalBefore += mojiBefore;
    totalAfter += mojiAfter;
    const reduction = mojiBefore - mojiAfter;
    if (reduction > 0) {
      console.log(`✓ ${path.relative('src', f)}: ${mojiBefore} → ${mojiAfter} (-${reduction})`);
    }
  }
}

console.log('\n=== CLEANUP SUMMARY ===');
console.log(`Files cleaned: ${cleaned}`);
console.log(`Mojibake before: ${totalBefore}`);
console.log(`Mojibake after: ${totalAfter}`);
console.log(`Reduction: ${totalBefore - totalAfter} chars (${((totalBefore-totalAfter)/totalBefore*100).toFixed(1)}%)`);
