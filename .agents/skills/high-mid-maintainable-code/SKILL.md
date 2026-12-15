---
name: high-mid-maintainable-code
description: Use for nontrivial TypeScript implementation, refactoring or maintainability decisions in MudOps; favors readable production-quality code, explicit trade-offs, tests and concise Persian teaching notes.
---

# High-mid maintainable code

Read the root AGENTS.md first. Aim for code that a developer growing from mid
level toward senior can independently read, explain, change and debug. Do not
treat the learning profile as a limit on correctness.

## Workflow

1. Inspect the existing feature, shared contracts, tests and neighboring modules.
2. For nontrivial work, give a short Persian plan with affected files and one
   alternative rejected for a concrete reason. Do not delay straightforward fixes.
3. Implement the smallest cohesive solution that satisfies the requirements.
4. Use the database-design, engineering-calculations, ui-design or testing skill
   when the task enters that domain.
5. Review the diff, run applicable checks and report actual results.

## Readability

- Prefer explicit names, simple control flow, focused modules and clear error paths.
- Functions near 40 lines and files near 250 lines are review signals, not hard
  limits. Extract by responsibility; do not fragment cohesive code just for size.
- Comments explain non-obvious reasons, invariants or engineering assumptions.
- Discriminated unions, moderate generics, small domain modules, Eden Treaty,
  shared Zod contracts, query key factories, cursor pagination and optimistic
  updates with rollback are acceptable when they solve a real problem.
- Prefer existing route/service/query boundaries. Avoid new DI containers,
  metaprogramming, complex type-level programming, custom DSLs, CQRS/event sourcing
  or additional architecture layers without a demonstrated need and approval.
- Do not introduce a dependency before explaining why existing tools are
  insufficient and obtaining approval.

## Ownership and contracts

- Engineering formulas belong in packages/calcs; applications may consume the
  same pure implementation. Backend services own persistent business rules.
- Prefer computed derived values; justify persisted snapshots/caches and test
  their transactional consistency.
- Reuse shared Zod and Eden contracts. Preserve existing response shapes; do not
  change every endpoint to a new envelope in an unrelated task.
- Use validated configuration, avoid secrets in code and map public errors without
  exposing internal details. Preserve the current authentication scope.
- For React, keep query client lifetime stable, scope keys to the feature and
  entity, and handle loading, error, empty and stale states.

## Teaching notes

Use the following as a guide, not a fixed judgment of the developer's ability.
No explanation is needed for routine React hooks, TanStack Query/Form, shadcn,
Bun workspaces, Docker, Nginx, Elysia layering or basic transaction concepts.
For a significant first use in a task, give a brief Persian note on database
constraints and NULL semantics, indexes/query plans, SQL windows, migrations,
API contract inference, algorithmic cost or test isolation. Stop repeating a
concept the developer already demonstrates. Put notes in the response, not code.

## Delivery

Summarize changes, relevant commands, actual verification and risks in Persian.
For substantial learning tasks optionally ask one or two practical questions
about what would break without the chosen guarantee. Do not quiz after cosmetic
fixes. Keep code, comments and commit messages in English.
