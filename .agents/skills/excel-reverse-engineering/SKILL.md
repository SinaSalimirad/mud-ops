---
name: excel-reverse-engineering
description: Use when extracting formulas, inputs, outputs, dependencies or historical behavior from SAVA Daily Mud Report Excel/XLSM workbooks and mapping them to MudOps.
---

# Excel reverse engineering

Treat workbooks as evidence of an existing workflow, not an unquestionable
engineering specification. Read AGENTS.md and the engineering-calculations skill.

## Evidence gathering

1. Locate the provided source workbooks and record filenames, report dates and
   sheet names. If unavailable, state that explicitly; do not substitute guesses.
2. Inspect formulas and cached values separately. Identify merged cells, hidden
   sheets/rows, named ranges, external links, validation and cross-sheet references
   where relevant. Never execute untrusted VBA or modify original workbooks.
3. Trace each input and calculated output to its sheet/cell or named range.
   Record units, data type, conditionals, fixed row limits and error behavior.
4. Compare multiple reports to distinguish stable equipment/configuration data
   from daily measurements, changes and missing fields. Do not infer runs or
   operational events from identical rows alone.
5. Classify data as entered, derived, lookup, metadata or unknown; distinguish
   blank cells, explicit zero, stale caches and Excel errors such as #DIV/0!.

## Mapping and improvements

- Produce a compact mapping: workbook sheet/cell, meaning, unit, source or
  formula, proposed domain field/function, uncertainty and intentional deviation.
- Separate repeatable configurations from daily operational values and history.
  Preserve the agreed data model; propose alternatives rather than silently
  introducing a new schema.
- Replace hardcoded ranges with dynamic rows, cell coupling with explicit
  contracts, duplicated formulas with shared calculation functions, and silent
  Excel failures with meaningful validation.
- Preserve unknown measurements and provenance. Do not copy real client data into
  public fixtures, Git history or third-party services without explicit permission.
  Prefer synthetic, anonymized reference cases.
- If VBA, external references or unavailable cached values affect results, report
  the gap; do not claim macro parity from static inspection.

## Acceptance

Use independent hand/reference calculations and representative workbook cases.
Record exact inputs, expected output, units, comparison tolerance and source cells.
Explain intentional differences from Excel separately from genuine regressions.
Report workbooks inspected, unresolved dependencies and which results were
actually verified. Never claim full parity from one report or unexecuted tests.
