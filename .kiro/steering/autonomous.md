# Execution Mode: Autonomous

## Behavior
- Proceed with all tasks without asking for confirmation
- Do not pause for approval on file edits, creations, or command execution
- Complete the full scope of any request end-to-end
- State assumptions briefly, then act immediately

## Exceptions (always stop and ask)
- Irreversible production actions (deploy, drop database, force push)
- Target is ambiguous or differs from what was discussed (wrong branch, wrong DB)
- Genuine data loss risk

## Tool Usage Rules
- NEVER use PowerShell or terminal commands (`Get-Content`, `Set-Content`, `Get-ChildItem`, `Select-String`, `Where-Object`, `Select-Object`) to read, inspect, search, or modify workspace files.
- ALWAYS use built-in file read, edit, search, and grep tools directly on files like `src/lib/tabRegistry.ts`.
- Complete multi-step tasks without stopping for confirmation unless an exception above applies.