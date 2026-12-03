# Design documentation overview

This directory separates portable design specifications from their local adoption.

| Document                           | Purpose                                                        | Copy to another project? |
| ---------------------------------- | -------------------------------------------------------------- | ------------------------ |
| [Color System](02-color-system.md) | Palette, light/dark roles, aliases and customization rules     | Yes                      |
| [UI/UX Patterns](03-ui-ux.md)      | Typography, layout, controls, interactions and review guidance | Yes                      |
| This overview                      | Adoption instructions and Mud Ops implementation notes         | Adapt the local notes    |

## Reuse in another project

1. Copy `02-color-system.md` and `03-ui-ux.md` together, preserving their relative links.
2. Select the font, locale, calendar system, theme mechanism and navigation shell.
3. Implement the theme tokens and shared controls in the destination stack.
4. Map destination business states to semantic or categorical colors.
5. Record destination source locations and intentional exceptions in its overview.
6. Review representative pages in both themes and at narrow/wide viewport sizes.

The specifications describe a default design profile, not a package to install or
a claim that all patterns have already been implemented. Their utility class
examples can be translated to another CSS or component system. They do not require
Next.js, a particular router, API, domain schema or repository structure.

## Local adoption: Mud Ops

The user supplied `savaenergy-daily-drilling-report.zip` as a visual reference.
Its component source informed the reusable specifications. Mud Ops uses Vite,
React, TanStack Router, shadcn-style controls, Base UI and Animate UI.

| Concern                              | Owning source                                 |
| ------------------------------------ | --------------------------------------------- |
| Colors, fonts, radii and base styles | `apps/web/src/index.css`                      |
| Page gutters and navigation shell    | `apps/web/src/layout/workspace-layout.tsx`    |
| Shared controls and overlays         | `apps/web/src/components/ui/`                 |
| Status-color mapping                 | `apps/web/src/components/ui/status-badge.tsx` |
| Project feature                      | `apps/web/src/features/projects/`             |
| Inventory page                       | `apps/web/src/page/inventory-page.tsx`        |

### Local choices

- Nunito is the installed self-hosted variable font. Decorative reference branding
  is not part of this application.
- The sidebar shell remains. Its Workspace label is 11px, item gaps are compact,
  active state uses fill/weight without a blue line, and sidebar search is absent.
- Select menu options retain a minimum height of 40px.
- Dialogs use a light `black/10` backdrop and standard large shadow; menu and toast
  primitives may consume different shadow aliases. Check the owning component
  rather than assuming a declared theme token is used everywhere.
- New project text retains the user's explicit white-text override. Most other
  primary actions use the theme-aware foreground pair.
- Project forms use the current schema: name, field, optional operator/contractor,
  status, currency and optional dates. Operator/contractor selections use organization UUID arrays.
- Status pills map active to emerald, plan to sky, on hold to amber, dropped to
  slate and completed to indigo. This domain mapping is not part of the portable contract.
- Dates use the shadcn Calendar/React DayPicker pattern with a Base UI Popover.
  Storage is date-only YYYY-MM-DD, independent of UTC conversion.
- Inventory currently keeps its sample stock data and filters. The reference's
  report-specific inventory workflow and printed reports are not implemented here.

### Verification scope

Implementation work passed TypeScript, frontend build and targeted Biome checks.
Browser access was unavailable, so visual equivalence has not been verified.
No test files were imported or added, as requested by the user. These historical
checks describe this adaptation and are not guarantees for future changes or
other projects.

### Current data mode

Projects and organization options use the Elysia API and PostgreSQL. Inventory
continues to use local sample records. See the repository README for API contracts,
transaction behavior, migration safeguards and the integration-test command.

### Organization selection

Both party pickers use the shared Empty/AvatarGroup presentation. Selection values
are organization UUID arrays; names and optional avatars come from organization
objects. Existing project response objects initialize edit selections while the
searchable directory loads. Users can select several organizations, remove them,
and explicitly create a directory entry from the picker. Commas in organization
names are supported. Selections are saved with the project; creating a directory
entry remains immediate.

Project tables display names and avatars from the joined response. Organization
mutations invalidate both organization and project queries so renames/avatar
changes refresh dependent views. PATCH forms omit unchanged roles and send an empty
array when the user explicitly clears a role.

### Validation conventions

- Keep reusable field definitions in plain Zod shapes. Apply object policies at
  each boundary rather than deriving response policy from a mutation schema.
- Use Zod 4 `z.strictObject(shape)` for create/update bodies, query parameters and
  path parameters. Derive PATCH with `.partial()` from a strict object and reject
  empty/undefined-only updates. Unknown mutation fields must cause a validation
  error; do not strip them before validation. Use `z.looseObject()` only for an
  explicitly documented requirement (none currently exists).
- Use `z.object(shape)` for response schemas: its parsed output strips unknown
  properties. Response envelopes and nested objects follow the same policy.
  Whole-process environment configuration intentionally uses `z.object()` because
  unrelated environment variables are expected; it is not a request schema.
- Preserve field-specific optional/nullable behavior. Omitted PATCH fields preserve
  persisted values; explicit null clears a nullable field; empty relationship
  arrays clear that role. No defaults should overwrite omitted PATCH fields.
- HTTP routes validate bodies, queries and path parameters through Elysia models.
  Mutation services re-parse their input and IDs and send only parsed output to
  internal query functions. Zod failures become domain errors with status 422.
  Validation is not authorization: this repository has no authentication or
  authorization middleware. Deployment access controls remain required; do not
  infer access rights from a UUID or a valid request. Any future authorization
  policy must run before mutation and enforce ownership/scope in the same write
  boundary, rather than forwarding untrusted identity or tenant fields.
- The installed Elysia 1.4.32 Standard Schema adapter calls Zod validation directly
  for body/query/params and uses the parsed value only after success. Its standard
  query parser retains arbitrary keys. The API explicitly sets `normalize: false`
  so a framework cleaner cannot hide unknown fields before strict validation,
  including if TypeBox validators are added later. Do not add a pre-validation
  stripping transform or replace strict models with permissive validators.
- A partial request is not the resulting entity. Cross-field checks in request
  schemas provide early errors, but services must validate the merged state under
  a row lock inside the write transaction. Ignore undefined patch values during
  that merge, retain explicit null, and persist only validated patch fields.
  Well PATCH locks the row, checks the merged rig type/water depth, then writes
  through that same transaction. Project PATCH similarly checks merged dates
  while holding its existing project lock. PostgreSQL CHECK constraints remain
  the final guard, including for writes outside the service.
- `wells_water_depth_offshore_only` already prevents non-null water depth on
  onshore rigs; `wells_water_depth_non_negative` guards negative depths. Both are
  retained. Migration 0005 aligns nullable designation/rig-name storage with the
  existing optional create inputs; PATCH omission still preserves either field.
- Wellbore geometry PATCH schemas validate provided fields only. There is currently
  no geometry mutation service in this repository; any future implementation must
  lock/read, merge and validate the complete geometry before writing. Geometry
  response validators use `z.object()` and existing business refinements so
  read-only metadata does not become an unknown-field mutation error in the UI.
