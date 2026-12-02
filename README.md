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

The web app uses browser routes such as `/projects` and `/inventory`. When deploying `apps/web/dist`, configure the host to serve `index.html` for direct requests to app routes.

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

## Demo data mode

Run `bun run dev:web` for the demo flows. Project listing, pagination,
creation, editing and deletion use fictional local
records; reloading the page restores the demo dataset. Inventory also uses sample
data. No backend or database configuration is required for these frontend flows.

## Wellbore workspace

The Wellbore page uses the Elysia API and an existing PostgreSQL database with the project, well, and wellbore tables applied. Configure `apps/api/.env` from its example, point `DATABASE_URL` to that database, and start both apps with `bun run dev`. Select an existing well to manage its geometry. A separate read-only sample is available when live data cannot be loaded or the database has no wells.

Vite forwards `/api` to `http://127.0.0.1:5000` by default. Set `MUD_OPS_API_URL` for a different development API address. A deployed web host must forward `/api` requests to Elysia and provide the deployment's access controls. The repository has no authentication middleware.
