---
name: code-review
description: Use when auditing or reviewing MudOps changes, modules, pull requests, database schemas, API behavior, engineering accuracy, UI regressions or repository health without automatically editing code.
---

# Code review

Read AGENTS.md. A review is read-only unless the developer also asks for fixes.
Establish the exact branch/commit, changed files and task scope. Inspect the
actual source and relevant call sites rather than relying on earlier reports.

## Review order

1. Data correctness: stale derived data, missing transactions, race conditions,
   NULL handling, unsafe migrations, incorrect units, incomplete geometry and
   changes to historical reports.
2. Business logic: duplicated formulas, inconsistent validation, unclear ownership.
3. Query cost: unbounded lists, JS-side filtering of large data, N+1, O(n^2),
   redundant/missing indexes. Allow bounded configurations when appropriate.
4. Contracts: shared Zod/Eden typing, request/response mismatches, missing imports,
   PATCH semantics and correct status codes.
5. Security: input validation, leaked errors, unsafe configuration, trust
   boundaries and missing access control. Do not assume authentication exists.
6. Tests: missing or inadequate unit, integration, regression and engineering
   reference cases; inspect whether CI actually runs them.
7. Readability and UI: responsibilities, naming, complexity, accessibility,
   loading/error/empty states, design consistency and responsive behavior.

## Report

- Prioritize verified findings by impact: P0 blocker, P1 serious correctness or
  security risk, P2 meaningful defect, P3 minor maintainability issue.
- For each finding give file:line or exact symbol, a concrete failure scenario in
  Persian, consequence, and the smallest practical correction.
- Separate confirmed defects from risks, missing functionality and subjective
  suggestions. Avoid padding the report with speculative findings.
- Inspect actual CI results for the reviewed SHA if available. A passing build is
  not evidence of engineering accuracy; a missing file is not proof of intent.
- If tests or runtime checks cannot run, say so. If no findings remain, report
  that with the review scope and remaining test gaps.

End with a prioritized remediation order. Do not change files, branches or
deployments as part of a review-only task.
