---
name: ui-design
description: Use when designing or implementing MudOps pages, mockups, forms, tables, dialogs, responsive layouts, navigation or engineering visualizations.
---

# UI design

Read AGENTS.md and docs/architecture/01-overview.md, 02-color-system.md and
03-ui-ux.md. Inspect current source in apps/web/src/index.css,
layout/workspace-layout.tsx and components/ui/. Existing source and explicit user
decisions override stale historical design notes.

## Visual and interaction rules

- Use the existing React/Vite/TanStack Router shell, Nunito font, shared
  shadcn-style/Base UI controls, theme tokens and Lucide icons.
- Preserve the current neutral light/dark palette, primary/foreground pair and
  semantic accents; do not introduce a separate visual theme per module.
- Match Project and Well pages for headers, summary cards, filters, tables,
  action menus, pagination and dialogs. Use existing page gutters.
- Keep primary actions visible; align row actions to the right. Row selection
  must not automatically open an edit dialog. Preserve the active section when
  switching wells and keep URL state consistent on refresh.
- Use the shared dialog layout, consistent fields, visible labels and errors,
  Cancel and confirmation actions. Prevent duplicate writes while pending.
- Keep user-entered values after failures. Distinguish loading, empty, stale and
  error states. Do not invent status fields not present in the domain model.
- Ensure keyboard access, focus visibility, semantic labels, responsive tables
  and light/dark contrast. Do not remove focus access to match a screenshot.
- Use English dates/labels in the current application and explicit unit labels.
  Use shared fraction parsing and unit formatting where applicable.

## Engineering visualization

- For BHA, default to a 2D SVG schematic, length-scaled view and cross section.
  Keep table selection and inspector synchronized. Label schematic distortion
  and any exaggerated width; do not imply a precise complex tool shape.
- Do not introduce 3D for BHA without an explicit requirement. Wellbore/Survey
  may have different needs. Reuse existing viewers and controls when appropriate.
- Unknown geometry must remain visually distinguishable; show clearance only
  when placement and actual bore data are available.
- Use packages/calcs for engineering results; do not duplicate physical formulas
  inside view components.

## Workflow and acceptance

Inspect the target page and at least one analogous implemented feature. For
mockups, identify sample data and proposed changes; for implementation, preserve
existing APIs and interactions. Use reusable components, avoid dependencies unless
approved, and verify both themes and narrow/wide layouts in a real browser when
available. Compare with the requested mockup; report any unverified visual details
or deliberate deviations. Do not claim pixel-perfect equivalence without evidence.
