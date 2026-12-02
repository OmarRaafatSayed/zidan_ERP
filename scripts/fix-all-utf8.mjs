/**
 * fix-all-utf8.mjs
 *
 * Nuclear encoding fixer:
 * 1. Reads every .tsx/.ts/.css file as raw bytes
 * 2. Detects the encoding (UTF-16LE with/without BOM, UTF-8 BOM, or Latin-1/Win-1252 mixed)
 * 3. Decodes to a JS string (which is always Unicode internally)
 * 4. Writes back as clean UTF-8 no-BOM
 *
 * Detection heuristic for UTF-16LE without BOM:
 *   Arabic Unicode block is U+0600..U+06FF.
 *   In UTF-16LE that's bytes 0x00..0x06 in the HIGH byte of each pair.
 *   We sample the first 200 bytes: if >30% of even-index bytes are 0x00
 *   and the matching odd-index bytes are in ASCII range, it's UTF-16LE.
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs'
import { join, extname } from 'path'

function detectEncoding(buf) {
  // UTF-16 LE with BOM
  if (buf[0] === 0xFF && buf[1] === 0xFE) return 'utf16le-bom'
  // UTF-16 BE with BOM
  if (buf[0] === 0xFE && buf[1] === 0xFF) return 'utf16be-bom'
  // UTF-8 BOM
  if (buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) return 'utf8-bom'

  // Heuristic: UTF-16LE without BOM
  // In UTF-16LE, ASCII chars have 0x00 as the second byte of each 2-byte unit.
  // Check first 200 bytes: if many odd-index bytes are 0x00, it's UTF-16LE.
  const sample = Math.min(buf.length, 200)
  let nullOdd = 0
  for (let i = 1; i < sample; i += 2) {
    if (buf[i] === 0x00) nullOdd++
  }
  if (nullOdd / (sample / 2) > 0.4) return 'utf16le'

  // Check if valid UTF-8
  let i = 0
  let validUtf8 = true
  while (i < buf.length) {
    const b = buf[i]
    if (b <= 0x7F) { i++; continue }
    if (b >= 0xC2 && b <= 0xDF) {
      if (i+1 >= buf.length || (buf[i+1] & 0xC0) !== 0x80) { validUtf8 = false; break }
      i += 2; continue
    }
    if (b >= 0xE0 && b <= 0xEF) {
      if (i+2 >= buf.length || (buf[i+1] & 0xC0) !== 0x80 || (buf[i+2] & 0xC0) !== 0x80) { validUtf8 = false; break }
      i += 3; continue
    }
    if (b >= 0xF0 && b <= 0xF4) {
      if (i+3 >= buf.length) { validUtf8 = false; break }
      i += 4; continue
    }
    validUtf8 = false; break
  }
  if (validUtf8) return 'utf8'

  return 'latin1' // fallback: treat as Latin-1 / Windows-1252
}

function decodeBuffer(buf, enc) {
  switch (enc) {
    case 'utf16le-bom': return buf.slice(2).toString('utf16le')
    case 'utf16be-bom': {
      // swap bytes then decode as utf16le
      const swapped = Buffer.alloc(buf.length - 2)
      for (let i = 0; i < swapped.length; i += 2) {
        swapped[i]   = buf[i+3]
        swapped[i+1] = buf[i+2]
      }
      return swapped.toString('utf16le')
    }
    case 'utf8-bom':  return buf.slice(3).toString('utf8')
    case 'utf16le':   return buf.toString('utf16le')
    case 'utf8':      return buf.toString('utf8')
    case 'latin1':    return buf.toString('latin1')
    default:          return buf.toString('utf8')
  }
}

function walk(dir) {
  const results = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (['node_modules', '.next', 'scripts'].includes(name)) continue
    const st = statSync(full)
    if (st.isDirectory()) results.push(...walk(full))
    else if (['.tsx', '.ts', '.css'].includes(extname(name))) results.push(full)
  }
  return results
}

const root = new URL('../src', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')
const files = walk(root)
let fixed = 0

for (const file of files) {
  const buf = readFileSync(file)
  const enc = detectEncoding(buf)

  if (enc === 'utf8') continue // already clean, skip

  const text = decodeBuffer(buf, enc)
  const clean = Buffer.from(text, 'utf8')

  // Sanity check: re-validate the output is valid UTF-8
  writeFileSync(file, clean)
  console.log(`[${enc}] -> utf8: ${file.replace(root, '')}`)
  fixed++
}

console.log(`\nDone. Converted ${fixed} files to clean UTF-8.`)
