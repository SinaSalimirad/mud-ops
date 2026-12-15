# MudOps — repository instructions

MudOps is a daily mud reporting and drilling-fluids engineering application.
Preserve domain correctness, historical records, and maintainability before adding
features or abstractions.

## Working agreement

- Communicate with the developer in Persian. Write source code, identifiers,
  comments, repository documentation and commit messages in English.
- For nontrivial changes, state a short plan, affected modules, and one meaningful
  alternative with its trade-off. Keep small fixes direct.
- Follow the requested scope and branch. Use the existing architecture and
  primitives. Do not add dependencies, redesign schemas or introduce major
  architectural patterns without the developer's approval.
- Read existing implementations, package scripts, migrations and relevant design
  documents before making changes. Do not overwrite unrelated work.
- Prefer readable production-quality code the developer can independently explain,
  test, debug and maintain. Never weaken correctness or security to simplify code.

## Architecture and ownership

- Bun workspaces; TypeScript; modular monolith.
- API: Elysia, Drizzle ORM and PostgreSQL in `apps/api`; follow existing
  route/service/query boundaries.
- Web: React, Vite, TanStack Router/Query/Form/Table, Tailwind and existing
  shadcn-style primitives in `apps/web`. Do not assume Next.js or Server Components.
- Shared contracts and constants: `packages/schemas` and `packages/constants`.
  Prefer existing Eden Treaty and shared Zod contracts over handwritten API types.
- Pure engineering functions and unit conversions: `packages/calcs`. Web, API and
  future desktop clients may call the same functions. Do not duplicate formulas.
- The API/database remain authoritative for persistence, transactional invariants
  and validation. Full offline desktop support with SQLite is a design goal, not
  a claim of existing implementation. Keep shared calculations platform-neutral.
- Authentication is not implemented at the inspected baseline. Validation is not
  authorization; do not claim tenant isolation or introduce authentication
  without an agreed design.

## Non-negotiable domain rules

- Unknown measurements are not zero. Distinguish missing, invalid, estimated and
  not-applicable results; never present a partial total as complete.
- Preserve explicit units, four decimal places for stored geometry, and internal
  calculation precision. Follow the established measurement normalization policy.
- Derive values from their source data unless an explicit history/performance
  requirement justifies persistence.
- Protect finalized historical DMR data from later edits to referenced records.
  Do not silently change existing report results or invent run history.
- Use database constraints and transactions for data integrity. Validate merged
  PATCH state under an appropriate lock when required. Never perform destructive
  migrations or reset non-test data as a verification shortcut.
- Paginate potentially unbounded lists; return full bounded configurations when
  engineering calculations require them.

## Relevant skills

Read the corresponding `SKILL.md` before applying its workflow. Use only relevant
skills; do not load all of them for a small task.

| Task | Skill under .agents/skills/ |
| --- | --- |
| Nontrivial implementation or refactoring | high-mid-maintainable-code |
| Schema, SQL, migrations, data consistency | database-design |
| Formulas, geometry, units, hydraulics | engineering-calculations |
| Extracting or comparing workbook behavior | excel-reverse-engineering |
| Review or audit | code-review |
| UI, forms, layout, visualization | ui-design |
| Tests, regression coverage, CI verification | testing |

UI references: `docs/architecture/01-overview.md`,
`02-color-system.md` and `03-ui-ux.md` in the same directory.
Historical notes may be stale; inspect current source before applying them.

## Verification and delivery

Use repository scripts from the root as applicable:

- `bun install --frozen-lockfile`
- `bun run check`
- `bun run typecheck`
- `bun test` (target relevant paths when appropriate)
- `bun run build`
- For schema changes: `bun run generate`, review the generated SQL,
  `bun run db:check`, then `bun run migrate` on a disposable database.
- For seed changes: verify repeat execution with `bun run seed` twice on test data.

Review the entire diff, ensure imported files exist and are tracked, and verify
the working tree or remote commit. Never claim a test, build, migration or visual
check passed unless it actually ran successfully. Report pre-existing failures,
unrun checks and limitations separately. Do not claim completion on pending CI.

Finish implementation tasks in Persian with changes, relevant run commands,
verification status and remaining risks. For meaningful learning tasks, include
one or two optional understanding questions; omit these for routine fixes.
