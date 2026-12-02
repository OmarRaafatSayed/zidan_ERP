/**
 * Detects UTF-16LE files (starting with 0xFF 0xFE BOM or alternating 0x00 bytes)
 * and UTF-8 BOM files, and re-saves them as clean UTF-8 no-BOM.
 * Also strips Windows-1252 single-byte artifacts.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs'
import { join, extname } from 'path'

function walk(dir) {
  const results = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (name === 'node_modules' || name === '.next' || name === 'scripts') continue
    const st = statSync(full)
    if (st.isDirectory()) results.push(...walk(full))
    else if (['.tsx', '.ts', '.css'].includes(extname(name))) results.push(full)
  }
  return results
}

const WIN1252 = { 0x85:'\u2026',0x91:'\u2018',0x92:'\u2019',0x93:'\u201C',0x94:'\u201D',0x95:'\u2022',0x96:'\u2013',0x97:'\u2014' }

const root = new URL('../src', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')
const files = walk(root)
let fixed = 0

for (const file of files) {
  const raw = readFileSync(file)
  let text

  // UTF-16 LE with BOM (0xFF 0xFE)
  if (raw[0] === 0xFF && raw[1] === 0xFE) {
    text = raw.toString('utf16le')
    console.log('UTF-16LE BOM:', file.replace(root,''))
  }
  // UTF-16 LE without BOM: detect by alternating 0x00 bytes
  else if (raw.length > 10 && raw[1] === 0x00 && raw[3] === 0x00 && raw[5] === 0x00) {
    text = raw.toString('utf16le')
    console.log('UTF-16LE (no BOM):', file.replace(root,''))
  }
  // UTF-8 BOM (0xEF 0xBB 0xBF)
  else if (raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF) {
    text = raw.slice(3).toString('utf8')
    console.log('UTF-8 BOM stripped:', file.replace(root,''))
  }
  else {
    // Possibly Windows-1252 artifacts mixed in UTF-8
    let changed = false
    const out = Buffer.alloc(raw.length * 3)
    let oi = 0
    for (let i = 0; i < raw.length; i++) {
      const b = raw[i]
      if (WIN1252[b] !== undefined) {
        const utf8 = Buffer.from(WIN1252[b], 'utf8')
        utf8.copy(out, oi); oi += utf8.length; changed = true
      } else { out[oi++] = b }
    }
    if (changed) {
      writeFileSync(file, out.subarray(0, oi))
      console.log('Win1252 fixed:', file.replace(root,''))
      fixed++
    }
    continue
  }

  // Write back as clean UTF-8 no-BOM
  writeFileSync(file, Buffer.from(text, 'utf8'))
  fixed++
}

console.log(`\nFixed ${fixed} files.`)
