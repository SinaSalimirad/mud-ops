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
  status, currency and optional dates. Text party fields are limited to 64 characters.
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

The web application uses fictional, in-memory demo projects from
`apps/web/src/features/projects/data.ts`. Listing, pagination, create, edit,
delete and project selection operate locally; the frontend makes no API requests.
Reloading the page resets project records. Shared schemas validate local form
submissions, including operators/contractors and date order. Inventory continues
to use its existing local sample stock records.

### Contractor selection

The project form uses a shadcn-style Empty state with an AvatarGroup instead of a
contractor text input. Find contractors opens a searchable local demo directory;
multiple selections show avatar initials and removable names. Existing names are
preserved during edits. Selection is stored in the current comma-separated
contractors field and respects its 128-character limit. No network or image
requests are made for contractor lookup; avatars use local fallback initials.
