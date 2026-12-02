/**
 * fix-encoding.mjs
 * Reads every .tsx/.ts/.css file in src/, detects Windows-1252 single-byte
 * characters that were injected by PowerShell Set-Content, and replaces them
 * with their correct UTF-8 equivalents, then writes back as clean UTF-8 no-BOM.
 *
 * Windows-1252 -> Unicode mapping for the bad bytes found:
 *   0x85 -> U+2026 HORIZONTAL ELLIPSIS  (but in code comments it was ASCII '...')
 *   0x91 -> U+2018 LEFT  SINGLE QUOTE
 *   0x92 -> U+2019 RIGHT SINGLE QUOTE   (apostrophe in JS strings)
 *   0x93 -> U+201C LEFT  DOUBLE QUOTE
 *   0x94 -> U+201D RIGHT DOUBLE QUOTE   (most common — appeared in Arabic comments)
 *   0x96 -> U+2013 EN DASH
 *   0x97 -> U+2014 EM DASH
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs'
import { join, extname } from 'path'

const WIN1252 = {
  0x85: '\u2026', // ellipsis
  0x91: '\u2018', // left single quote
  0x92: '\u2019', // right single quote / apostrophe
  0x93: '\u201C', // left double quote
  0x94: '\u201D', // right double quote
  0x96: '\u2013', // en dash
  0x97: '\u2014', // em dash
}

function walk(dir) {
  const results = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (name === 'node_modules' || name === '.next') continue
    const st = statSync(full)
    if (st.isDirectory()) results.push(...walk(full))
    else {
      const ext = extname(name)
      if (['.tsx', '.ts', '.css', '.mjs'].includes(ext)) results.push(full)
    }
  }
  return results
}

const root = new URL('../src', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')
const files = walk(root)

let fixedCount = 0

for (const file of files) {
  const raw = readFileSync(file)
  let changed = false
  const out = Buffer.alloc(raw.length * 3) // worst case: every byte expands
  let oi = 0

  for (let i = 0; i < raw.length; i++) {
    const b = raw[i]
    if (WIN1252[b] !== undefined) {
      // Replace with UTF-8 encoding of the correct character
      const utf8 = Buffer.from(WIN1252[b], 'utf8')
      utf8.copy(out, oi)
      oi += utf8.length
      changed = true
    } else {
      out[oi++] = b
    }
  }

  if (changed) {
    writeFileSync(file, out.subarray(0, oi))
    console.log('Fixed:', file.replace(root, ''))
    fixedCount++
  }
}

console.log(`\nDone. Fixed ${fixedCount} files.`)
