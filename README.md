# Mud OPS

Bun workspace monorepo. Run installation and shared commands from the repository root.

## Requirements

- Bun 1.4.5 (pinned in `package.json`)

## Getting started

```sh
bun install
bun run dev
```

`bun run dev:web` starts only the web app. Vite prints its local URL when it starts.

The web app uses browser routes such as `/projects` and `/wells`. When deploying `apps/web/dist`, configure the host to serve `index.html` for direct requests to app routes.

## Structure

```text
apps/
  api/                  Elysia API and Drizzle PostgreSQL schemas
  web/                  React, Vite, Tailwind CSS, and shadcn UI
packages/
  constants/            Shared enum values
  schemas/              Shared Zod validation schemas
biome.json              Shared lint, formatting, and import rules
tsconfig.base.json      Shared TypeScript compiler options
package.json            Workspace commands and shared development tools
bun.lock                Dependency lockfile for the entire repository
```

Each directory matching `apps/*` or `packages/*` with a `package.json` is a workspace. Keep app-specific dependencies in that app. Shared development tools live at the root.

The API's PostgreSQL schema entry point is `apps/api/src/db/schemas/index.ts`. Table definitions live alongside it, and reusable columns live in `shared/`.

## Commands

| Command                        | Purpose                                         |
| ------------------------------ | ----------------------------------------------- |
| `bun run dev`                  | Start all apps in parallel                      |
| `bun run dev:web`              | Start the web app                               |
| `bun run build`                | Typecheck and build all apps                    |
| `bun run typecheck`            | Check apps and shared packages                  |
| `bun run db:check`             | Check Drizzle migration history consistency     |
| `bun run migrate`              | Apply pending PostgreSQL migrations             |
| `bun run seed`                 | Insert additive development demo data           |
| `bun run lint`                 | Run Biome lint rules                            |
| `bun run format`               | Format supported files                          |
| `bun run format:check`         | Check formatting without writing                |
| `bun run check`                | Check lint, formatting, and import organization |
| `bun run check:fix`            | Apply Biome's safe fixes and formatting         |
| `bun run --filter web preview` | Preview the built web app                       |

The web workspace also exposes `lint`, `format`, `format:check`, and `check`, using the shared root Biome configuration. TypeScript is installed once at the root; both web TypeScript configurations extend `tsconfig.base.json`.

For a reproducible install and validation:

```sh
bun install --frozen-lockfile
bun run check
bun run typecheck
bun run build
```

Install dependencies from the root and commit the root `bun.lock` with dependency changes. Dependency directories, build output, and local environment files are ignored by Git.

## Local data and seed

Projects, organization options, wells and wellbore geometry use the Elysia API
and PostgreSQL. Inventory UI has been removed. Configure `apps/api/.env` from its
example, then run from the repository root:

```sh
docker compose up -d postgres
bun run migrate
bun run seed
bun run dev
```

The development seed inserts four fictional demo organizations, five projects,
five wells, five illustrative demo catalog products, 25 actual geometry sections
and 25 planned sections. Project and well examples cover every lifecycle status;
one completed project has no wells. Demo product measurements are examples only,
not operational or vendor reference data.
Operator/contractor assignments include shared organizations and multiple parties.
Stable UUIDs make repeat runs skip existing records, preserving user edits; the
whole seed is transactional. Assignments are added only for newly inserted
projects, so repeat runs preserve changed or cleared relationships. Existing demo
projects from earlier seed versions are not given new assignments automatically.
Seeding is disabled when `NODE_ENV=production`. It never truncates tables.

## Shared product catalog

The shared Product Catalog stores reusable product definitions. Project-specific
origin and price are stored separately in `project_products`; adding a catalog
product does not automatically assign it to any project.

Migration `0003_dapper_sharon_ventura.sql` creates the `product_unit` enum and
`products` table, including positive size/specific-gravity checks, the equipment
quantity rule, and a case-insensitive unique index over name, unit, size and
specific gravity. Migration `0004_even_mole_man.sql` creates
`project_product_origin` and `project_products`, with project/product foreign
keys, a unique project-product assignment and positive optional pricing.

The Product API is available at `/api/products`:

| Method | Path   | Behavior                                        |
| ------ | ------ | ----------------------------------------------- |
| GET    | `/`    | Paginated catalog; supports `q`, `unit`, `sort` |
| GET    | `/:id` | Product details                                 |
| POST   | `/`    | Create a catalog product; returns 201           |
| PATCH  | `/:id` | Update supplied fields                          |
| DELETE | `/:id` | Delete an unused product; returns 204           |

List query parameters are `page` (default 1), `pageSize` (default 20, maximum
100), `q` (case-insensitive name search), `unit` (optional exact unit filter)
and `sort` (`newest`, `oldest`, `name` for A–Z, or `name-desc` for Z–A).
These four sort options match the Project directory. Product size and specific gravity use
three-decimal numeric precision. Equipment requires a positive whole-number
quantity and does not accept specific gravity. Duplicate catalog definitions
return 409; invalid measurements return 422. A product referenced by a project
cannot be deleted and returns 409.

Project assignments are managed under `/api/projects/:id/products`:

| Method | Path             | Behavior                                 |
| ------ | ---------------- | ---------------------------------------- |
| GET    | `/`              | List products assigned to the project    |
| POST   | `/`              | Assign a catalog product; returns 201    |
| PATCH  | `/:assignmentId` | Update project-specific origin and price |
| DELETE | `/:assignmentId` | Remove the assignment; returns 204       |

Apply database changes with `bun run migrate`. `bun run seed` inserts five
clearly named illustrative demo catalog products in non-production environments.
The seed is additive and repeatable; it does not seed project-specific prices or
origins because those values must be chosen for each project.

## Wellbore workspace

Wellbore navigation contains Overview, Actual Geometry and Planned Geometry. Actual's 2D/3D controls remain inside its workspace; the
standalone Schematic, Cutaway, Compare and Validation navigation items are removed.

Open **Wellbore** from the main sidebar. It opens the current well, or the first
available well when entering from outside a well workspace. Use the well switcher
to load another well's persisted actual and planned sections. The geometry tables,
validation, inspector, section forms and interactive Three.js cutaway remain
available. `/wellbore` opens this same workspace.

Run `bun run migrate` before using this version against an existing database.
The checked-in migration history currently contains `0000` through `0006`:
`0000_steep_ares.sql` creates projects, wells and actual/planned wellbore geometry,
and `0005_wellbore_measurement_scale.sql` updates the stored measurement
precision. Migration `0006_archive_retired_inventory.sql` moves previously deployed
inventory tables into the `retired_inventory` schema, preserving records and
releasing references to active wells and project products. The checked-in migration history does not create Directional Survey
tables; if upgrading a database from an older, separately deployed Survey
implementation, inspect that database and back it up before cleaning up any
retired tables.

The API exposes these paths under `/api/wells/:id/wellbore`:

| Method | Path                                        | Behavior                                            |
| ------ | ------------------------------------------- | --------------------------------------------------- |
| GET    | `/`                                         | Well identity, actual geometry and planned sections |
| POST   | `/actual`, `/planned`                       | Create a section; returns 201                       |
| PUT    | `/actual/:sectionId`, `/planned/:sectionId` | Replace section details                             |
| DELETE | `/actual/:sectionId`, `/planned/:sectionId` | Delete section; returns its ID                      |

Mutation bodies include `well_id`, which must match the URL. Updates/deletions
also match the section's well ID. Missing wells/sections return 404, invalid
geometry returns 422, and dependent records prevent deleting a well.

Vite forwards `/api` to `http://127.0.0.1:5000` by default. Set `MUD_OPS_API_URL` for a different development API address. A deployed web host must forward `/api` requests to Elysia and provide the deployment's access controls. The repository has no authentication middleware.

## Wellbore capacity and volume calculations

Calculations live in `@mud-ops/calcs`; shared request/response validation lives
in `@mud-ops/schemas`. The Wellbore API exposes the following read-only operations
under `/api/wells/:id/wellbore`. All require an existing well.

| Method | Path                              | Input                                                    |
| ------ | --------------------------------- | -------------------------------------------------------- |
| POST   | `/calculations/circular-capacity` | `bore_diameter_inch`                                     |
| POST   | `/calculations/circular-volume`   | `bore_diameter_inch`, `length_m`                         |
| POST   | `/calculations/annular-capacity`  | `outer_diameter_inch`, `inner_diameter_inch`             |
| POST   | `/calculations/annular-volume`    | `outer_diameter_inch`, `inner_diameter_inch`, `length_m` |
| POST   | `/calculations/section-annulus`   | `outer_section_id`, `inner_section_id`                   |
| GET    | `/actual/:sectionId/volume`       | Actual section ID in the path                            |

Bodies are strict JSON objects. Diameters are inches; lengths are metres of MD.
Capacity responses contain `capacity_m3_per_m` and `capacity_bbl_per_m`.
Volume responses also contain `length_m`, `volume_m3` and `volume_bbl`.
Saved-section responses include their IDs, diameters and the calculated MD interval.
No calculated values are stored and no migration is required.

Circular capacity is `PI / 4 * (diameter_inch * 0.0254)^2`.
Annular capacity is `PI / 4 * 0.0254^2 * (outer_diameter_inch^2 - inner_diameter_inch^2)`.
Volume is capacity multiplied by MD length. Computation retains full precision;
one barrel is exactly `0.158987294928 m3`. The supplied workbook's WBG sheet
links to DMR's circular-volume calculations, which use the same geometric formula
but round intermediate values and use `6.29 bbl/m3`; last-digit differences are expected.

A saved section uses `bore_diameter_inch`, which represents the hole diameter for
Open Hole and the ID for a tubular, over `bottom_md_m - top_md_m`.
For two saved actual sections, the outer boundary uses the enclosing section's
bore/ID and the inner boundary uses the inner tubular's OD. The shared interval is
`max(top MD)` through `min(bottom MD)`. Planned records have no stored top MD or
tubular ID and are not accepted by these saved-section operations.

Invalid dimensions, reversed/equal diameters, identical section IDs, intervals
without positive overlap, and an Open Hole inner section return 422. Missing
wells or sections (including sections belonging to another well) return 404.
Saved-section calculations read the well and geometry in one repeatable-read,
read-only transaction so their dimensions and depths come from the same snapshot.

## Lifecycle status update

Project and well lifecycle values are `active`, `on hold`, `suspended`, `planned`
and `completed`. The `project_status` and `well_status` PostgreSQL enums are
created with these values by `0000_steep_ares.sql`, matching the shared constants.
No separate lifecycle-status migration is currently required.

## Confirmed project deletion

Ordinary `DELETE /api/projects/:id` still returns 409 with
`code: PROJECT_HAS_DEPENDENCIES` when child records prevent deletion. The UI then
shows a separate confirmation step, including the project name and the number of
wells and actual/planned wellbore sections from
`GET /api/projects/:id/deletion-preview`.

To delete the project and its contents, the user must type its exact name.
`POST /api/projects/:id/delete-all` accepts `{ "confirmation": "exact project name" }`
and returns 204. The server verifies the current name while holding the project
lock, locks the project's wells, and deletes their actual/planned sections, wells
and the project in one transaction. Organization assignments are removed; shared
organizations remain. Any failure rolls back the transaction. This endpoint uses
the application's existing access model; name confirmation is an additional
confirmation step, not authentication or authorization.

Projects are deleted individually from their row action menus. Table selection
checkboxes remain available; there is no bulk deletion action.

## Well API

The Well module follows the existing model/query/service/route architecture and
uses the shared schemas exported by `@mud-ops/schemas`. Apply the reviewed Drizzle
migrations with `bun run migrate` before using `/api/wells`.

| Method | Path             | Behavior                                                   |
| ------ | ---------------- | ---------------------------------------------------------- |
| GET    | `/api/wells`     | Paginated list; optional `project_id` and `status` filters |
| GET    | `/api/wells/:id` | Well details                                               |
| POST   | `/api/wells`     | Create a well; returns 201                                 |
| PATCH  | `/api/wells/:id` | Update supplied fields; preserves omitted fields           |
| DELETE | `/api/wells/:id` | Delete a well; returns 204                                 |

Create requires `project_id`, `name`, `designation`, `well_type`, `rig_name` and
`rig_type`. `status` and `water_depth` are optional and nullable. Existing shared
constants define valid enum values. Field names follow the existing snake_case
Well database schema. Names are trimmed and limited to 64 characters. Water depth
uses the existing integer storage: 0 through 2147483647, offshore only; no unit
conversion is introduced. To change an offshore well with a depth to onshore,
send `rig_type: "onshore"` and `water_depth: null` together.

List accepts `page` (default 1) and `pageSize` (default 20, maximum 100), returning
`{ data, meta: { total, page, pageSize } }`. Detail/create/update return `{ data }`
with ISO timestamp strings. Invalid input or a missing referenced project returns
422, a missing well returns 404, and a duplicate name in the same project or a
blocked deletion returns 409. Foreign keys prevent deleting a project with wells
and deleting wells with existing dependent records. PATCH constraints are checked
atomically against the resulting database row.

The `wells` table and its project foreign key are created by
`0000_steep_ares.sql`. Apply migrations in journal order with `bun run migrate`;
do not manually create or drop the table to work around migration history.

## Confirmed well deletion

Ordinary `DELETE /api/wells/:id` remains protected by foreign keys. Dependency
conflicts return 409 with `code: WELL_HAS_DEPENDENCIES`. The well deletion dialog
uses `GET /api/wells/:id/deletion-preview` to show counts of actual/planned
wellbore geometry, including zero counts.

`POST /api/wells/:id/delete-all` accepts `{ "confirmation": "exact well name" }`.
The server validates that name without trimming or changing case while holding
an exclusive row lock on the well. Actual/planned geometry and the well are deleted in one transaction; any failure rolls back the
operation. The project and organizations remain. Successful deletion returns 204.
Wells are deleted individually from their row action menus. Table selection
checkboxes remain available; there is no bulk deletion action. No schema
migration is required.

The sections and daily-report modules have schema drafts but no migrations yet;
confirmed well deletion does not query or delete those unimplemented tables.
Any other foreign-key dependency still prevents deletion and rolls back the
transaction rather than being bypassed.
