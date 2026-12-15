---
name: database-design
description: Use for PostgreSQL and Drizzle schema design, migration review, SQL queries, constraints, indexes, transactions, clone/reorder flows and historical data integrity in MudOps.
---

# Database design

Read AGENTS.md, the affected schemas, query/service code, migration journal and
existing deletion policies. Do not assume an architecture proposal is deployed.

## Model and constraints

- Describe the row's meaning, identity, ownership, cardinality, lifecycle and
  source of truth before changing a schema. Use existing UUID and timestamp helpers.
- Set required fields explicitly; distinguish NULL, zero and omitted PATCH fields.
  PostgreSQL UNIQUE normally permits multiple NULL values; CHECK permits unknown
  results. Combine constraints appropriately.
- Enforce foreign keys, business uniqueness, positive values and cross-field
  geometry invariants in the database as well as boundary validation. Numeric
  measurements must reject PostgreSQL NaN; respect numeric precision and scale.
- Use four decimals for stored geometric measurements. Reuse shared measurement
  normalization and explicit unit suffixes.
- A BHA component is grouped by (well_id, number) and ordered by position in the
  current single-table model. Keep this model unless explicitly asked to redesign.
  Explain limitations of group references, number reuse and history preservation.

## Queries and concurrency

- Filter, sort, aggregate and paginate potentially unbounded datasets in SQL.
  Small complete engineering configurations may be processed in memory.
- Use SQL aggregation or window functions for running totals where appropriate.
  Use deterministic ordering and avoid N+1 queries and repeated full-list scans.
- Add indexes for actual query shapes; inspect existing composite indexes before
  adding redundant ones. Use EXPLAIN (ANALYZE, BUFFERS) on safe representative reads
  when performance evidence is needed.
- Protect read/modify/write flows with a transaction and an appropriate lock or
  isolation level. Document the invariant, lock order and retry strategy.
- For BHA clone/number allocation, serialize cooperating writers for the destination
  well; never rely on unprotected MAX(number) + 1. Reorder atomically without
  intermediate uniqueness violations. Reject cross-configuration component IDs.
- Validate the merged state on PATCH, preserving omitted fields and explicit null.
  Map expected PostgreSQL constraint errors such as 23505 and 23503 to public errors.
- Check deletion previews, dependent modules and historical reports before deleting.
  Do not assume an FK or soft-delete column alone preserves report history.

## Migration workflow

1. Inspect the current schema, migration journal and database assumptions.
2. Change schema and generate using bun run generate; review SQL and snapshots.
3. For existing data, plan backfill, validation, locks and compatibility before
   adding restrictive constraints. Never rewrite already-applied migrations casually.
4. Run bun run db:check and bun run migrate against a disposable PostgreSQL database.
   Test fresh install and upgrade from the previous relevant schema when possible.
5. If seed changes, verify idempotence without overwriting user-edited data.
   Use db:push only for explicitly disposable local prototypes.
6. Add regression/integration tests and document rollback or forward-recovery risks.

Report the constraints, query shapes, migration assumptions, tests and any
unresolved concurrency/offline-sync or historical integrity issues.
