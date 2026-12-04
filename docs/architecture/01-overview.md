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
| Wells directory and workspace        | `apps/web/src/features/wells/`                |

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
- Status pills use theme pairs: active is green (success), planned gray (neutral),
  on hold yellow (warning), suspended red (danger), and completed blue (info).
  This domain mapping is not part of the portable contract.
- Dates use the shadcn Calendar/React DayPicker pattern with a Base UI Popover.
  Storage is date-only YYYY-MM-DD, independent of UTC conversion.
- Inventory UI and its navigation/routes have been removed. Database schemas for
  future inventory work are retained.

### Verification scope

Implementation work passed TypeScript, frontend build and targeted Biome checks.
Browser access was unavailable, so visual equivalence has not been verified.
No test files were imported or added, as requested by the user. These historical
checks describe this adaptation and are not guarantees for future changes or
other projects.

### Current data mode

Projects, organization options, wells and wellbore geometry use the Elysia API
and PostgreSQL. The development seed supplies persistent demo projects, wells and
actual/planned geometry. See the repository README for API contracts,
transaction behavior, migration safeguards and the seed command.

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

### Wells directory and workspace

- `/wells` uses the existing TanStack table, table primitives, status badges and
  project pagination controls. Create/edit use one centered Dialog form and the
  shared well validation schema and constants. Project names/options come from
  `useProjectOptions`; Wells requests use Eden and React Query.
- `/wells/:wellId` is the Overview. Nested routes are `wellbore`, `daily-reports`,
  `drill-string`, `mud-properties`, `mud-pumps` and `solid-control`.
  A shared parent owns the well header, context and switcher. The URL is the
  selected-well source; query keys include its ID. Tabs and Overview module links
  share `features/wells/modules.ts`. Switching wells retains the active route.
- Directory filters, sorting, page size and page live in URL search parameters.
  The directory uses Projects table styling with summary cards and a filter toolbar.
  Workspace links carry the validated directory state for
  All wells navigation, including after a refresh. No global selected-well store
  was added. The legacy `/wellbore` entry redirects to the Wells directory.
- Wells API supports paginated CRUD, but no text search, sorting or aggregates. The frontend loads all pages before applying local
  search, filtering, sorting, pagination and totals. This is appropriate for the current small
  directory; large datasets need server search/sorting/aggregate endpoints.
- Wellbore lazily reuses the existing tables, validation, inspector, section
  forms and Three.js viewer. Geometry queries/mutations use the active well ID
  and the shared API origin. The registered Wellbore API persists actual/planned
  sections and constrains every mutation to the well in the URL. The renderer,
  standalone implementation and sample data are preserved. Inventory UI is removed;
  the remaining engineering tabs are explicit placeholders.
- Optional designation can be left unspecified when creating a well, but the
  current PATCH contract cannot clear a persisted designation. Edit therefore
  offers valid replacement values only for an existing designation.
- Migration 0006 registers the wellbore tables. `bun run seed` adds four fictional
  organizations, five projects, five wells and 25 actual/25 planned sections using
  stable IDs without replacing existing records. Projects and wells cover all
  lifecycle statuses, and one project has no wells. Shared operator/contractor
  assignments are inserted only for new projects, preserving user relationship
  changes on repeat runs. Test files and their execution command have been removed.
  Browser verification remains unavailable.

### Application notifications

- One Sonner Toaster is mounted under the theme provider in `main.tsx`.
  `components/ui/toast.tsx` configures its icons, bottom-right position, three
  visible notifications, 12px gaps and safe viewport offsets. Its z-index of 70
  sits above application dialogs (50) and select menus (60).
- `lib/notifications.ts` keeps Sonner's API and supplies duration defaults:
  success/info use four seconds; errors and warnings persist unless overridden.
  Loading and promise lifecycle handling remain owned by Sonner. Callers can
  supply native `action`, `description`, `id`, and `duration` options.
- `index.css` styles native Sonner parts: neutral popover body, semantic icon
  containers, wrapping descriptions, compact actions and a top-right close button.
  Sonner owns live announcements, pause-on-hover, stacking and dismissal; motion
  respects reduced-motion preferences.
- Mutation UI owns each notification, updating one ID from loading to success or
  error. No global mutation error handler duplicates those messages. Field errors
  remain in forms, and the geometry Validation panel remains the persistent source
  of engineering issues. A contextual geometry warning links to that panel.

### Query feedback

- Shared feedback lives in `components/shared/`: query alerts and centered error/
  empty panels, summary cards, and table-body skeleton rows. Feature components
  own query state, contextual copy, and retry callbacks. Skeletons respect reduced
  motion and keep placeholder cells out of screen-reader announcements.
- Directory headers, URL filters, table columns, and pagination geometry remain
  visible during initial loading. Missing counts are never represented as zero.
  Initial errors remain visible during retry; valid cached rows and metrics stay
  mounted through background fetches and failures.
- Projects summary and directory derive from the same existing canonical query;
  wells, project context, organization options and wellbore geometry retain their
  separate query keys. A context-query failure does not hide valid well data.
- Retries refetch only their owning query, disable while fetching, and use
  `cancelRefetch: false` to deduplicate repeated activation. Passive query errors
  use inline feedback; Sonner remains for explicit mutations. Error copy uses
  existing notification helpers and available HTTP status metadata.
- The geometry workspace retains its well-specific component identity during
  refetches, preserving the viewer, camera, selection and visibility state.

### Form state

- TanStack Form (`@tanstack/react-form`) owns draft values, field metadata,
  validation errors and submission lifecycle for project, well, actual/planned
  geometry, organization creation and individual deletion confirmations.
  React Query continues to own API mutations and cache invalidation; dialogs and table selection remain ordinary UI state.
- Register editable inputs with `form.Field`, use `useStore` for reactive
  dependencies, and guard submission with the live `form.state.isSubmitting`.
  Custom controls forward change and blur events while retaining existing UI.
  Do not keep a parallel `useState` copy of a form's values/errors/pending state.
- Shared Zod schemas remain the validation source. `lib/form-errors.ts` maps their
  issues into TanStack Form's field/form errors. Validate on submit and revalidate
  changed values after the first attempt. Parse successful values again at the
  mutation boundary so numeric conversions, null behavior and trimmed text match
  the API contracts. Server field errors remain attached to the current draft.
- Failed async submissions set form errors and reject to preserve TanStack Form's
  failure state; event handlers consume that rejection after the existing inline
  feedback and mutation-owned Sonner notification handle it. Input values remain
  available for retry. Nested organization creation uses a button action and
  guarded Enter handling rather than nesting HTML forms.
- Destructive name confirmation compares the exact original string, including
  case and whitespace. The server remains responsible for authorization and
  deletion safeguards; migrating the form must not relax those checks.

### Project creation from a well

- The well form's searchable Project picker reuses its existing project-options
  query and supports explicit creation from a typed name, following the
  organization pickers. Creation uses TanStack Form, the shared project name
  schema and the existing create mutation. New projects start Planned with currency unspecified,
  matching the standalone creation form defaults.
- After success, the returned project is retained in the options cache and selected
  for the well. The well draft remains intact. Project creation is immediate;
  saving or cancelling the well is a separate operation. While creation is pending,
  duplicate submission and dismissal are disabled. Failures keep the typed name
  and previous well selection available for retry.

### Engineering well overview

- The shared well header and route-based navigation remain; the duplicate context
  strip was removed. Overview composes four compact engineering metrics, wellbore
  geometry, general information and module availability from the active well.
- `components/overview/well-overview.tsx` reuses the existing well-scoped Wellbore
  query. Actual TD is the maximum actual bottom MD, planned TD the maximum planned
  section TD, and actual count includes all sections. Empty geometry has no depth;
  it is not reported as zero or confused with current drilled depth.
- `wellbore/components/schematic-2d/` contains a pure SVG layout and read-only
  renderer with independent depth/radial scaling, actual top/bottom intervals,
  concentric hatched pipe walls, shoes, open-hole formation marks, a depth ruler
  and spaced annotations. Colors reuse the existing viewer palette. Section IDs
  synchronize pointer/focus highlighting with the section summary. The overview
  does not import Three.js or change the lazy full Wellbore workspace.
- Actual/planned geometry currently share one API response and query; failures
  are localized to that source while well details remain visible. Cached geometry
  survives refresh failures with a warning. Pending queries show skeletons, and
  successful empty actual data offers the existing Configure wellbore route.
- Wellbore availability reflects its actual/planned records. Other engineering
  routes remain placeholders and are labeled Not implemented. Latest daily report
  is Not available: no report dates, counts or other module data are fabricated.

Overview visual sizing uses an approximately 59/41 desktop split with stretched
card alignment and a 63/37 internal split above 720px of wellbore-card width.
Summary cards have an 88px minimum height; card headings use 18px and supporting
text 13px. The SVG uses a compact 520-unit viewBox, at least 390 units of plotted
MD, proportional radial exaggeration and non-scaling boundary strokes. Ruler
intervals adapt to plotted height; annotation rows stay spaced and long details
wrap without reducing the engineering font size. General information is an
unruled definition list. Visual comparison remains unverified: no reference image
accompanied the text refinement request, and browser access was unavailable.

The overview schematic uses a monotonic radial display transform: tubular wall
regions receive more display space and annular gaps are compressed within the
same envelope. Boundary order and measured-depth positions remain unchanged;
engineering values and annotations still use the stored dimensions. The schematic
footer explicitly discloses radial and wall-thickness exaggeration. This
presentation transform is confined to the SVG and does not affect the 3D viewer.

The compact overview now collapses annular display gaps so neighboring tubular
walls touch. Measured depths and stored diameters remain unchanged. Per-record
outline/hatch accents are derived from the existing light/dark viewer palette
and reused in the section list; these distinguish records without assigning new
casing classifications. The schematic footer discloses collapsed annular gaps.

Open Hole is drawn with nominal bore boundaries and short outward formation
marks, without pipe walls, casing shoes or an outer diameter. These marks are
schematic symbols rather than measured bore roughness; the stored bore diameter
and measured-depth interval remain authoritative.

The shared well header no longer contains the well switcher or Edit well button,
including its loading state. It no longer fetches the well directory for a
switcher. Edit remains available in Overview's General information card; the
All wells link and route-based module navigation are preserved.

### Dedicated Wellbore overview workspace

- `/wells/:wellId/wellbore` now opens the engineering Overview. It retains the
  parent well header/navigation and uses the URL well UUID for queries, writes,
  and its compact well switcher. Component identity resets presentation state
  across wells. Internal navigation scrolls to existing overview sections or
  switches the drawing mode; Compare is explicitly unavailable. No separate
  Actual, Planned, Compare, Validation, or Workflow routes were introduced.
- `wellbore/components/overview/` composes the summary strip, visualization,
  saved-depth/section summaries, inline inspector, display controls, and actual
  and planned tables. `deriveGeometry` owns overview totals, signed TD difference,
  deterministic ordering, and the existing schema/duplicate advisory results.
  Visibility never changes engineering summaries or validation input.
- One local discriminated selection identifies actual/planned database records;
  creation is separate local state. The existing `SectionSheet` form can render
  inline, retaining TanStack Form, shared Zod schemas, Open Hole normalization,
  field/server feedback, reset, and mutation pending behavior. Local record changes
  confirm draft dismissal; TanStack Router's existing blocker and browser unload
  confirmation protect route/well changes. Drafts never become saved geometry
  until the existing mutation confirms persistence and updates the query cache.
- Overview SVG options support selection, per-ID visibility, annotations,
  centerline and depth grid. Its optional spaced radial transform allocates a
  preferred 12-unit hatched material width and retains annular gaps and bore
  space, shrinking the display widths within the available radial envelope.
  The general Well Overview keeps its existing compact transform. Stored
  measurements and Three.js geometry are unchanged.
- Three.js still loads only after requesting 3D. Its existing scene, camera,
  fullscreen and demand rendering are reused. Once loaded, it stays mounted
  across drawing-mode changes to retain camera state. Depth/grid controls and
  section visibility share overview presentation state. Direct 3D record picking
  is not supported by the existing line renderer.
- Actual and planned records remain one canonical response/query. Initial failure
  affects both datasets under the existing API contract; localized panels offer
  retry, and refetch failures preserve valid cached data. Independent source
  failures would require a future API/query contract change.
- No automated tests were added or run for this change. Manual visual review
  could not run because the browser host was unavailable; the referenced approved
  HTML and screenshot were absent from the supplied attachment/local downloads.
  Exact reference fidelity and interactive browser behavior remain unverified.

The general Well Overview now reuses `WellboreVisualizationCard` from the dedicated
workspace, including its 2D/3D selector, spaced hatched SVG, actual section depth totals,
and selectable actual section summary. On desktop, the card occupies the wider left column; General information
and Engineering data stack in the right column. Narrow screens stack the columns. Both views
use `deriveGeometry` and the existing well-scoped query; Three.js remains lazy
until 3D is requested. This supersedes the earlier general-overview compact
transform, 59/41 outer grid, and SVG-only description above.

The schematic uses a nested mechanical cross-section style with neutral hatched
material, strong colored bore edges, square stepped end symbols, and lightly
filled rough open-hole edges. Each independent Top/Bottom MD interval is retained,
including liner laps. End symbols stay within their own MD interval and available
annular display clearance; they do not represent measured couplings or changes to
stored OD. Leaders remain straight and badges retain the stored section type.
No wall-intersection engine or overlap warnings are part of this visual change.

Tubular drafting details distinguish square conductor collars, bevelled casing
shoes, and stepped liner heads with a head seam. These remain schematic symbols,
not measured hardware. Head and shoe clearance are calculated over their own MD
windows, with a display gap retained beside neighboring walls. Tubular material
uses denser alternating hatch directions and a subtle section-colored bore band.
The Open Hole profile and its depth/radial mapping remain unchanged in this
refinement. A static SVG preview using the existing sample geometry was visually
reviewed; this is not browser verification of the full application.

Depth summary displays Conductor TD, Surface casing TD, Liner TD, and Total depth
from all saved actual sections, independent of visibility. Conductor/Liner use
the maximum Bottom MD of their type; Total depth uses the maximum across all
actual geometry. Surface casing TD uses the
maximum Casing Bottom MD, following the corrected display convention; this does not add a stored casing classification.
Missing section types display an em dash.

Wellbore internal navigation now has an Actual Geometry view. It shows the existing
actual table beside the shared inline inspector, using the same queries, CRUD,
selection and draft state as Overview. Switching views retains unsaved drafts and
keeps the visualization mounted to preserve its camera and presentation settings.
Other internal actions retain their existing Overview sections.

The Workspace sidebar has a collapsible Wells group with a single Wellbore
child using the Layers icon. Wellbore has no sidebar children; its view navigation
remains inside the module. Wells links to the directory and its separate chevron
toggles the group. The Wellbore child opens the active well's workspace, or the
directory to choose a well when no well UUID is in the route. Internal views
remain URL-backed and preserve drafts during presentation-only navigation.

The Wells sidebar disclosure uses the installed Animate UI Base UI Collapsible
primitive (`Root`, `Trigger`, `Panel`) with a 250ms transition. The root renders the
existing sidebar list item; the trigger composes with its centered menu action.
The panel owns animated mounting/unmounting and its trigger/panel accessibility
relationship. Wells remains a directory link, and Wellbore remains a leaf item.

The Actual Geometry tab is currently an empty workspace at the user's request
for a fresh design. Its previous table/inspector composition is removed from
that view. Overview's shared geometry tools, persistence and stored records are
retained; this UI reset does not delete engineering data.

The Actual Geometry rebuild now starts with the shared Wellbore visualization
card in a three-column desktop layout: Visualization controls on the left,
schematic/cutaway in the center, and the shared depth/actual-section summary
on the right. Narrow screens stack these regions. The same mounted card and presentation state serve Overview and
Actual; switching 2D/3D inside Actual stays on that tab. The previous Actual table
and inspector are still absent from that view. Creation uses Overview's inspector.

In Actual Geometry, Depth summary and Sections (actual) are embedded as the left
panel of the Wellbore overview card, separated from the drawing by a subtle
divider. Section visibility controls occupy the separate right column. Controls
and diagram share one presentation state; narrow screens stack the regions.

The 3D viewer's existing toolbar is portaled into Display settings in the scoped
workspace, including layers, depth labels, zoom, grid, orientation axes, camera
fit/reset and fullscreen. Only the active view mounts that toolbar target. The
renderer/camera stay mounted; fullscreen temporarily renders its toolbar locally,
while standalone viewers retain their original controls when no target is supplied.

Display settings uses switches for 3D depth labels, the ground grid, and the
orientation axes. The embedded viewer omits its duplicate Layers menu, since
Section visibility already controls individual records. The grid lies at MD 0,
converted into the renderer's shallowest-MD-rebased coordinates; camera framing
includes that datum when actual sections start below zero depth.

Camera actions (zoom in/out, fit, reset and fullscreen) now occupy an icon-only
vertical toolbar to the left of the 3D canvas. Tooltips name each action; arrow
keys and Home/End move focus within the toolbar. The toolbar floats at the top-left inside the canvas viewport and reserves no
separate column. Display settings retains the depth-label,
ground-grid and axes switches. The same toolbar supports entering/exiting
fullscreen without a second labeled fullscreen button above the canvas.

The 3D hand tool enables free screen-plane camera panning, with pointer capture
for both horizontal and vertical movement. Orbit is disabled while the hand tool is active;
fit/reset recenters the view. Resizing retains the presentation pan offset.
Wheel/pinch zoom and direct +/- canvas-key zoom are disabled: zoom changes use
the toolbar actions. Fit view uses the Focus icon. Engineering coordinates and
saved geometry are unaffected by these presentation interactions.

Active toolbar toggles use the blue info color with a contrasting icon. The
redundant 3D Cutaway / Actual geometry heading is removed above the canvas;
the viewer retains an accessible name.

The shared 2D and 3D drawing regions use the same responsive viewport height
(clamp of 24rem, 60dvh, 35rem), including their loading placeholders. The 3D
section-type legend floats inside the bottom of the canvas, with room reserved
for the orientation gizmo. The visible interaction-help line and numeric radial
exaggeration readout are removed. Geometry dimensions and radial scaling are
unchanged; camera fitting reserves room for the in-canvas legend.
