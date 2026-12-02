# Mojibake UTF-8 Cleanup Bugfix Design

## Bug Details

### Bug Condition
Runs of U+0080-U+00FF plus smart quotes (U+2018/U+2019/U+201C/U+201D), bullet U+2022, ellipsis U+2026, and box-drawing U+2500-U+259F that, when re-encoded as latin1 and decoded as UTF-8, yield valid Arabic (U+0600-U+06FF) — or, failing that, decode validly under the CP437 table.

**Formal Specification:**
```
FUNCTION isBugCondition(run)
  INPUT: run of type string (candidate char run)
  OUTPUT: boolean
  RETURN run consists of chars in [U+0080-U+00FF, U+2018/2019/201C/201D, U+2022, U+2026, U+2500-U+259F]
         AND latin1RoundTrip(run) is valid UTF-8 containing U+0600-U+06FF
         OR cp437RoundTrip(run) is valid UTF-8 containing U+0600-U+06FF
END FUNCTION
```

### Examples
- `Ø§ÙØ±ÙØ¹` → `الرع` (latin1 double-encoding of Arabic)
- `Ø²ÙŠØ¯Ø§Ù` → `زيدان` (brand name corrupted in UI strings)
- Box-drawing runs from CP437 misreads → corresponding Arabic when table-decoded

## Overview
Automated script `scripts/fix-mojibake-final.cjs` repairs double-encoded Arabic (latin1-as-UTF-8, plus CP437 variants) across `src/` by round-tripping candidate runs through `Buffer.from(run,'latin1').toString('utf8')`, replacing only when the result is valid UTF-8 and contains Arabic (U+0600-U+06FF). Fallback: CP437 table for runs failing the latin1 round-trip. Iterate until residual mojibake scan is 0.

## Glossary
- **Bug_Condition (C)**: run of U+0080-U+00FF / smart quotes / bullet / box-drawing chars whose latin1 round-trip decodes to valid Arabic.
- **Property (P)**: after fix, decoded run is clean Arabic, no U+FFFD.
- **Preservation**: non-matching content (clean Arabic, ASCII, genuine accents) stays byte-identical; prisma/, i18n.ts's 467 translations, and API/business logic untouched.

## Bug Condition
```
FUNCTION isBugCondition(run)
  RETURN run consists of chars in [U+0080-U+00FF, U+2018/2019/201C/201D, U+2022, U+2026, U+2500-U+259F]
         AND latin1RoundTrip(run) decodes to valid UTF-8 containing U+0600-U+06FF
END FUNCTION
```

## Expected Behavior
Correct Arabic text restored; scan for residual mojibake returns 0; `npx tsc --noEmit` and `npm run build` pass.

## Correctness Properties
Property 1: Bug Condition - Latin1 Round-Trip Restores Arabic
_For any_ run where isBugCondition holds, the fixed file SHALL contain the decoded valid Arabic in place of the run. **Validates: Requirements 2.1, 2.2, 2.3**

Property 2: Preservation - Non-Mojibake Content Unchanged
_For any_ content not matching isBugCondition, files SHALL remain byte-identical. **Validates: Requirements 3.1, 3.2, 3.3, 3.5**

## Hypothesized Root Cause
Mojibake chars are stored as valid UTF-8 code points (double-encoded), so byte-level regex/Buffer approaches on the whole file fail; per-run targeted decoding is required.

## Fix Implementation
Create `scripts/fix-mojibake-final.cjs`; run; rescan; iterate until 0; then `npx tsc --noEmit` and `npm run build`.

## Testing Strategy
- Exploratory: scan before fix shows ~24,433 mojibake chars across 55 files.
- Fix check: post-run scan = 0.
- Preservation: clean Arabic/ASCII files unchanged; tsc + build pass.
