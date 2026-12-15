---
name: testing
description: Use for Bun unit tests, PostgreSQL integration tests, regression coverage, engineering reference cases, migration verification and CI test execution in MudOps.
---

# Testing

Read AGENTS.md, package scripts, current tests and .github/workflows/ci.yml.
Treat tests as part of behavior changes, not a separate optional phase.

## Test strategy

- Use bun:test for pure functions, schemas, validators and domain mappers.
  Test normal, zero, empty, null, invalid and boundary inputs as applicable.
- For a bug fix, write a regression case that reproduces the failure and would
  fail without the fix. Name tests as observable behavior.
- For database services, use real disposable PostgreSQL with migrations applied,
  isolated/reset data and deterministic fixtures. Do not mock Drizzle to assert
  SQL constraint or transaction correctness.
- Never run destructive setup/cleanup against an existing development or production
  database. Use an explicit test connection and safety guard; if no isolated
  database is available, report integration tests as unrun.
- Test API validation, error responses, cross-well scope, atomic rollback, clone
  independence, concurrent number allocation and reorder invariants when relevant.
- For calculations, derive expected values independently of production code;
  include unit conversion, geometry gaps, incomplete totals and tolerance checks.
- For UI, test important state transitions and user workflows with existing test
  infrastructure. Check empty, error, pending and keyboard behavior. Do not add a
  browser-testing dependency without approval.

## Execution

Run the appropriate subset from the root:

    bun install --frozen-lockfile
    bun run check
    bun run typecheck
    bun test
    bun run build

For database changes run bun run db:check and bun run migrate against a disposable
database; test upgrades and repeatable seed behavior as appropriate. Do not use
db:push to replace migration verification.

If adding or completing test infrastructure, ensure CI actually executes the tests
after required database setup; use a test job or step and keep existing workflow
security settings. A test file that is never run by CI is a coverage gap.
Do not mark a failing test skipped merely to make CI green.

## Report

List test commands, pass/fail counts when available, database/browser environment,
new regression cases and any skipped or blocked checks. Distinguish existing
failures from regressions caused by the task. Review the complete diff and tracked
imports before declaring success. Never infer successful execution from source
inspection or pending GitHub Actions.
