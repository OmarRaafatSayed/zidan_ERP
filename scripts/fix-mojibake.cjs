#!/usr/bin/env node
/**
 * Repairs mojibake: UTF-8 text was decoded with a wrong single-byte codepage
 * (latin-1 in app pages, CP437 in src/lib/i18n.ts) and re-saved as UTF-8.
 * A few bytes were lost in earlier passes; those decode to U+FFFD and are
 * collected in fix-report.json for curation.
 *
 * Usage: node scripts/fix-mojibake.cjs [--dry]
 */
const fs = require('fs');
const path = require('path');

const DRY = process.argv.includes('--dry');
const ROOT = path.resolve(__dirname, '..');

const table = fs
  .readFileSync(path.join(__dirname, 'cp437-table.txt'), 'ascii')
  .split(',').map(Number);
const cp437Rev = new Map();
table.forEach((cp, b) => { if (!cp437Rev.has(cp)) cp437Rev.set(cp, b); });

function encodeLine(line, codec) {
  const bytes = [];
  for (const ch of line) {
    const cp = ch.codePointAt(0);
    if (cp < 0x80) { bytes.push(cp); continue; }
    const b = codec === 'latin1' ? (cp <= 0xff ? cp : null) : cp437Rev.get(cp);
    if (b === null || b === undefined) return null;
    bytes.push(b);
  }
  return Buffer.from(bytes);
}

function tryLine(line, codec) {
  const bytes = encodeLine(line, codec);
  if (bytes === null) return null;
  const dec = bytes.toString('utf8');
  if (/[\u0080-\u009F]/.test(dec)) return null; // still mojibake
  const arabic = /[\u0600-\u06FF]/.test(dec);
  const punct = /[\u2500-\u257F\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u0152\u0153]/.test(dec);
  const changed = dec !== line;
  if (changed && (arabic || punct)) return dec;
  return null;
}

function fixText(text) {
  const outLines = [];
  const badLines = [];
  let codecVotes = { latin1: 0, cp437: 0 };
  const lines = text.split('\n');
  lines.forEach((raw, i) => {
    const cr = raw.endsWith('\r');
    const line = cr ? raw.slice(0, -1) : raw;
    if (!/[^\x00-\x7F]/.test(line)) { outLines.push(raw); return; }
    let best = null;
    for (const codec of ['latin1', 'cp437']) {
      const dec = tryLine(line, codec);
      if (f === undefined && i < 5 && false) console.log(i, codec, JSON.stringify(dec));
      if (dec) { best = dec; codecVotes[codec]++; break; }
    }
    if (best) {
      outLines.push(best + (cr ? '\r' : ''));
      if (best.includes('\uFFFD')) badLines.push({ line: i + 1, text: best.trim().slice(0, 200) });
    } else {
      outLines.push(raw);
      badLines.push({ line: i + 1, unreversed: true, text: line.trim().slice(0, 200) });
    }
  });
  return { text: outLines.join('\n'), badLines, codecVotes };
}

function walk(d) {
  let r = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (['node_modules', '.next', '.git', 'scripts'].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) r = r.concat(walk(p));
    else if (/\.(ts|tsx|js|jsx|json|md)$/.test(e.name)) r.push(p);
  }
  return r;
}

const targets = [...walk(path.join(ROOT, 'src')), 'README.md', 'TEST_CHECKLIST.md'].filter((p) =>
  fs.existsSync(path.join(ROOT, p))
);

const report = [];
for (const f of targets) {
  const orig = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (!/[^\x00-\x7F]/.test(orig)) continue;
  const { text, badLines, codecVotes } = fixText(orig);
  if (text !== orig) {
    console.log(`${f}: fixed (codec votes ${JSON.stringify(codecVotes)}), flagged lines: ${badLines.length}`);
    if (!DRY) fs.writeFileSync(path.join(ROOT, f), text, 'utf8');
  }
  if (badLines.length) report.push({ file: f, badLines });
}
fs.writeFileSync(path.join(__dirname, 'fix-report.json'), JSON.stringify(report, null, 2));
console.log(DRY ? 'DRY RUN - nothing written' : 'written');
console.log('flagged detail in scripts/fix-report.json');
