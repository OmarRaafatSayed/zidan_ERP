# Implementation Plan

## Overview
Automated cleanup of double-encoded Arabic mojibake across `src/` followed by build verification.

## Tasks

- [ ] 1. Write and run scripts/fix-mojibake-final.cjs (latin1 round-trip + CP437 fallback, Arabic validation, src/ only)
  - _Requirements: 2.1, 2.2, 2.6_
- [ ] 2. Rescan src/ for residual mojibake; iterate script until 0
  - _Requirements: 2.3, 2.7_
- [ ] 3. Verify preservation: clean Arabic/ASCII untouched, prisma/ and i18n.ts untouched
  - _Requirements: 3.1, 3.2, 3.3_
- [ ] 4. Verify npx tsc --noEmit and npm run build pass
  - _Requirements: 2.5_

## Notes
Exploration/preservation are enforced by the scan (before: ~24,433 chars/55 files, after: 0) and byte-identity of non-matching files. See design.md.
