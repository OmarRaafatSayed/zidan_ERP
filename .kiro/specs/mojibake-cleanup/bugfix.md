# Bugfix Requirements Document

## Introduction

The زيدان ERP codebase contains **24,433+ mojibake characters** across **55 files** in the `src/` directory. Arabic UTF-8 text (e.g., `ال`, `المسؤول`) was misinterpreted as latin1/CP437 during prior encoding operations, resulting in corrupted display sequences like `Ø§Ù`, `Ø§ÙÙâ¦Ø³Ø¤ÙÙ` throughout UI strings, JSX comments, and translation keys.

The existing `scripts/fix-mojibake.cjs` cleanup script successfully processed `src/lib/i18n.ts` (467 clean translations) but only removed **2,550 characters (9.5%)** from the remaining files using a latin1-only round-trip approach. The script fails to decode:
- **Multi-stage encoding corruption** (UTF-8 → latin1 → CP437 mixed sequences)
- **Information-loss cases** where bytes were replaced with `�` (U+FFFD) in earlier passes

This bugfix ensures **100% automated mojibake cleanup** across all affected source files while preserving ASCII code, English text, and non-Arabic Unicode.

---

## Bug Analysis

### Current Behavior (Defect)

**1.1** WHEN the script processes files with multi-byte Arabic mojibake sequences (e.g., `Ø§Ù` = UTF-8 bytes 0xD8A7 0xD984 misread as latin1) THEN the system only attempts latin1 round-trip decoding and fails to recover the original Arabic text `ال`

**1.2** WHEN the script encounters mixed codec corruption (characters requiring both latin1 and CP437 decoding in the same line, e.g., `Ø§ÙÙâ¦Ø³Ø¤ÙÙ`) THEN the system votes for a single codec per file and produces incomplete fixes

**1.3** WHEN the script processes files with zero non-ASCII bytes (already clean) THEN the system skips them correctly BUT does not report coverage statistics (files processed vs. files skipped vs. mojibake remaining)

**1.4** WHEN the script encounters unreversible sequences (bytes already corrupted to U+FFFD in prior passes) THEN the system logs them to `fix-report.json` BUT does not apply pattern-based fallback recovery

**1.5** WHEN the script completes execution THEN the system reports total changes BUT does not validate that zero mojibake characters remain using the detection regex `[\u00C0-\u00FF]+`

---

### Expected Behavior (Correct)

**2.1** WHEN the script processes files with multi-byte Arabic mojibake sequences (e.g., `Ø§Ù`) THEN the system SHALL apply a hybrid decode approach: (a) attempt latin1 round-trip, (b) attempt CP437 round-trip, (c) fall back to pattern-based replacement from a curated mojibake→Arabic mapping table

**2.2** WHEN the script encounters mixed codec corruption THEN the system SHALL process each line independently (no file-level codec voting) and select the decoding that produces valid Arabic Unicode (U+0600–U+06FF range) without control characters (U+0080–U+009F)

**2.3** WHEN the script processes files with zero non-ASCII bytes THEN the system SHALL skip them AND include them in a final summary report showing: `{totalFiles, filesProcessed, filesSkipped, mojibakeCharsRemoved, mojibakeCharsRemaining}`

**2.4** WHEN the script encounters unreversible sequences (U+FFFD present in source) THEN the system SHALL apply pattern-based replacement using common Arabic word mappings (e.g., `Ø§ÙØ¥Ø¯Ø§Ø±Ø©` → `الإدارة`, `Ø§ÙØ¥Ø¹Ø¯Ø§Ø¯Ø§Øª` → `الإعدادات`) extracted from the successfully cleaned `i18n.ts`

**2.5** WHEN the script completes execution THEN the system SHALL validate that **zero mojibake characters** remain by re-scanning all processed files with the detection pattern `[\u00C0-\u00FF]+` and report success/failure with specific file:line references for any remaining corruption

---

### Unchanged Behavior (Regression Prevention)

**3.1** WHEN the script processes files containing ASCII-only code (function names, variable declarations, English comments) THEN the system SHALL CONTINUE TO preserve them byte-for-byte without modification

**3.2** WHEN the script processes files containing valid UTF-8 Unicode (emojis, arrows, mathematical symbols, non-Arabic scripts) THEN the system SHALL CONTINUE TO preserve them without corruption

**3.3** WHEN the script processes files in the exclusion list (`node_modules`, `.next`, `.git`, `scripts`, database files) THEN the system SHALL CONTINUE TO skip them entirely

**3.4** WHEN the script encounters files with CRLF line endings (`\r\n`) THEN the system SHALL CONTINUE TO preserve the original line-ending style

**3.5** WHEN the script writes `fix-report.json` THEN the system SHALL CONTINUE TO log unreversible lines (with `{file, line, text}` structure) for manual review, BUT additionally include a `success: boolean` flag and `remainingMojibakeCount: number` summary

**3.6** WHEN the script runs in `--dry` mode THEN the system SHALL CONTINUE TO perform all processing logic without writing changes to disk

**3.7** WHEN the script processes TypeScript/JSX files (`*.ts`, `*.tsx`) THEN the system SHALL CONTINUE TO preserve syntax validity (string literals, JSX attributes, template literals must remain parseable)

---

## Bug Condition Methodology

### Bug Condition Function

```pascal
FUNCTION isBugCondition(line)
  INPUT: line of type string
  OUTPUT: boolean
  
  // Returns true when the line contains mojibake corruption
  RETURN /[\u00C0-\u00FF]/.test(line) AND 
         (hasArabicMojibakePattern(line) OR hasMixedCodecCorruption(line))
END FUNCTION

FUNCTION hasArabicMojibakePattern(line)
  // Common Arabic mojibake sequences:
  // Ø§Ù = ال (the)
  // Ø§ÙÙâ¦ = الم (admin/management)
  // Ø§Ø® = اخ (choose)
  RETURN /Ø[§-»]|Ù[Ù-†]/.test(line)
END FUNCTION

FUNCTION hasMixedCodecCorruption(line)
  // Mixed latin1 + CP437 sequences with box-drawing or special chars
  RETURN /[\u00C0-\u00FF]/.test(line) AND /[â€"ââ€¦â€˜â€™â€œâ€]/.test(line)
END FUNCTION
```

### Property Specification: Fix Checking

```pascal
// Property: All mojibake sequences are decoded to valid Arabic UTF-8
FOR ALL line WHERE isBugCondition(line) DO
  fixedLine ← hybridDecode(line)
  
  ASSERT NOT /[\u00C0-\u00FF]/.test(fixedLine)  // No latin1 chars remain
  ASSERT /[\u0600-\u06FF]/.test(fixedLine)      // Contains valid Arabic
  ASSERT NOT /[\u0080-\u009F]/.test(fixedLine)  // No control chars
  ASSERT syntaxValid(fixedLine)                 // TS/JSX parseable
END FOR
```

### Property Specification: Preservation Checking

```pascal
// Property: Non-buggy content is preserved byte-for-byte
FOR ALL line WHERE NOT isBugCondition(line) DO
  ASSERT F(line) = F'(line)
END FOR

// Where:
// F  = original fix-mojibake.cjs script
// F' = enhanced hybrid-decode script
```

### Counterexample

**Input (corrupted):**
```typescript
displayName: 'Ø§ÙÙâ¦Ø³Ø¤ÙÙ Ø§ÙØ±Ø¦ÙØ³Ù',  // src/lib/AuthContext.tsx:26
```

**Expected Output (fixed):**
```typescript
displayName: 'المسؤول الرئيسي',  // "Chief Administrator" in Arabic
```

**Current Script Output (incorrect):**
```typescript
displayName: 'Ø§ÙÙâ¦Ø³Ø¤ÙÙ Ø§ÙØ±Ø¦ÙØ³Ù',  // UNCHANGED - latin1 round-trip fails
```

---

## Validation Criteria

The bugfix is considered **complete** when:

1. ✅ All 55 affected files pass validation: `grep -P "[\u00C0-\u00FF]" src/` returns **0 matches**
2. ✅ Script final report shows: `mojibakeCharsRemaining: 0`
3. ✅ `npm run build` succeeds with zero TypeScript errors
4. ✅ Manual spot-check of top 10 affected files shows clean Arabic text in browser DevTools
5. ✅ All files in exclusion list remain untouched (git diff shows no changes to `node_modules/`, `.git/`, etc.)
