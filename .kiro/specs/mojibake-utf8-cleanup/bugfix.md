# Bugfix Requirements Document

## Introduction

After an initial i18n rebuild of the زيدان ERP (Next.js sports academy management) project, roughly 24,433 mojibake characters remain across 55 files under `src/`. Arabic text is stored as latin1/CP437-encoded sequences (e.g. `Ø§Ù` instead of `ال`) inside UI strings, comments, labels, and placeholders. The existing latin1 round-trip cleanup pass removed only 2,550 characters, and the regex-based `strong-cleanup.cjs` matched nothing, because the mojibake characters are themselves stored as valid UTF-8 code points (double-encoded): the original Arabic UTF-8 bytes were misread as latin1, and those latin1 characters were then saved as UTF-8. The fix must restore all affected Arabic text to clean UTF-8 Arabic Unicode without touching database/Prisma models or business/API logic, and without manual retyping (an automated script solution is required).

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a `src/` file contains Arabic text that was double-encoded (Arabic UTF-8 bytes misread as latin1, then saved as UTF-8 code points in the U+0080–U+00FF range) THEN the system renders corrupted sequences such as `Ø§ÙÙâ¦Ø§ÙÙØ©` instead of proper Arabic in UI labels, placeholders, and comments.
1.2 WHEN the latin1 round-trip fix `Buffer.from(str, 'latin1').toString('utf8')` is applied to the affected files THEN the system leaves most of the ~24,433 mojibake characters unrepaired (only 2,550 removed), because the mojibake code points are already valid UTF-8 and do not round-trip.
1.3 WHEN the existing `strong-cleanup.cjs` regex `[\u00C0-\u00FF]+` with Buffer decoding runs against the affected files THEN the system matches 0 sequences, failing to detect multi-byte double-encoded runs.
1.4 WHEN a `src/` file contains CP437-style mojibake (box-drawing and similar characters) or mixed encodings within the same file THEN the system leaves those sequences corrupted as well, since no script handles the mixed latin1/CP437 cases.
1.5 WHEN the UI of affected pages (visitors, departments, home, players, report, finance, subscriptions, settings, and ~46 others) is viewed THEN the system displays corrupted Arabic wherever mojibake strings exist.

### Expected Behavior (Correct)

2.1 WHEN a `src/` file contains a run of characters in the range U+0080–U+00FF (plus smart quotes U+2018/U+2019/U+201C/U+201D and bullet U+2022) forming double-encoded Arabic THEN the system SHALL encode that run back to its original bytes as latin1, decode the bytes as UTF-8, and replace the run in the file — but only when the decoded result validates as proper Arabic UTF-8 text.
2.2 WHEN a run fails UTF-8/Arabic validation after the latin1→UTF-8 round-trip THEN the system SHALL leave that run unchanged (or report it for manual review) rather than writing garbage, and SHALL attempt the CP437 interpretation for runs that decode as valid Arabic under CP437.
2.3 WHEN the cleanup script completes THEN the system SHALL leave zero mojibake matches when `src/` is scanned with the detection pattern (latin1/CP437 mojibake indicators such as `Ø§Ù`).
2.4 WHEN Arabic translation keys are present THEN the system SHALL remain consistent with the 467 clean UTF-8 Arabic translations already rebuilt in `src/lib/i18n.ts` (brand: زيدان ERP).
2.5 WHEN the fix is applied THEN the system SHALL pass `npx tsc --noEmit` with zero errors and `npm run build` shall succeed with zero errors.
2.6 WHEN the cleanup script runs THEN the system SHALL operate purely as an automated Node.js script (scripts/ directory, `.cjs`), requiring no manual retyping of Arabic text.
2.7 WHEN database/Prisma models or business/API logic are processed THEN the system SHALL NOT modify them (no changes to `prisma/schema.prisma`, model definitions, or API/business logic semantics).

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a `src/` file contains already-clean UTF-8 Arabic (e.g. the 467 translations in `src/lib/i18n.ts`) THEN the system SHALL CONTINUE TO leave that text byte-for-byte identical.
3.2 WHEN a `src/` file contains pure ASCII content THEN the system SHALL CONTINUE TO leave it unchanged.
3.3 WHEN the script encounters legitimate uses of U+0080–U+00FF characters that are not mojibake (e.g. genuine French/Spanish accented text in comments) and whose latin1 re-encoding does not decode to valid UTF-8 THEN the system SHALL CONTINUE TO preserve them unchanged.
3.4 WHEN the TypeScript exports and LocaleContext fixes already applied (DICTS, translate, getMonthName, LocaleContext param order) are in place THEN the system SHALL CONTINUE TO compile without those errors resurfacing.
3.5 WHEN the application's business logic, API routes, and Prisma schema operate after cleanup THEN the system SHALL CONTINUE TO behave identically to before the fix (only text encoding changes, no semantic changes).
