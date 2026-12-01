# Design Pattern

This document records the shared design system and patterns from the original application. Mud Ops applies the palette to its Vite web app through `apps/web/src/index.css`, with Nunito typography, neutral primary actions and blue focus and navigation accents. The original layouts and printed report patterns serve as references for future screens.

## Theme and token sources

- Tailwind CSS 4.3.5 uses CSS-first configuration in `apps/web/src/index.css`. The shadcn configuration uses `base-nova`, CSS variables, a neutral base and Lucide icons. Mud Ops shared controls use Base UI and Animate UI.
- The body uses `bg-background text-foreground`. Base styles set `border-border outline-ring/50` globally, apply pointer cursors to enabled buttons and hide native number input steppers.
- The CSS columns below define the Mud Ops palette, including `--chart-*`, `--success-*`, `--warning-*`, `--danger-*`, `--info-*` and `--neutral-*`. The hex columns preserve the palette from the original specification.

## Color tokens

### Surfaces, text and borders

| CSS token                | Light CSS                  | Dark CSS                   | Light spec hex | Dark spec hex |
| ------------------------ | -------------------------- | -------------------------- | -------------- | ------------- |
| `--background`           | `oklch(0.97 0.001 106.4)`  | `oklch(0.159 0 0)`         | `#f5f5f4`      | `#0d0d0d`     |
| `--surface`              | `oklch(1 0 0)`             | `oklch(0.217 0.002 106.6)` | `#ffffff`      | `#1a1a19`     |
| `--surface-subtle`       | `oklch(0.985 0.001 106.4)` | `oklch(0.195 0.002 106.6)` | `#fafaf9`      | `#151514`     |
| `--foreground`           | `oklch(0.145 0 0)`         | `oklch(0.952 0.004 91.4)`  | `#0a0a0a`      | `#f0efec`     |
| `--foreground-secondary` | `oklch(0.374 0.009 67.6)`  | `oklch(0.812 0.015 102.5)` | `#44403c`      | `#c3c2b7`     |
| `--muted-foreground`     | `oklch(0.518 0.009 80.7)`  | `oklch(0.689 0.01 93.6)`   | `#6b6863`      | `#9d9b94`     |
| `--border`               | `oklch(0.923 0.003 48.7)`  | `oklch(0.292 0.004 106.6)` | `#e7e5e4`      | `#2c2c2a`     |
| `--divider`              | `oklch(0.949 0.003 84.6)`  | `oklch(0.26 0.004 106.7)`  | `#efeeec`      | `#242422`     |
| `--input`                | `oklch(0.869 0.004 56.4)`  | `oklch(0.347 0.005 106.7)` | `#d6d3d1`      | `#3a3a37`     |
| `--chip`                 | `oklch(0.958 0.003 84.6)`  | `oklch(0.255 0.004 106.7)` | `#f2f1ef`      | `#232321`     |

Use `background` for the canvas, `surface` for white or dark cards and popups, `surface-subtle` for a lightly differentiated surface, and `chip` for muted fills and selected states. `foreground` is the primary reading color. `foreground-secondary` is the mid-emphasis tier and `muted-foreground` is used for hints, placeholders, secondary metadata and table headings. `border`, `divider` and `input` provide container, row and control boundaries.

### Interactive colors

| CSS token              | Light CSS                  | Dark CSS                   | Light spec hex | Dark spec hex |
| ---------------------- | -------------------------- | -------------------------- | -------------- | ------------- |
| `--primary`            | `oklch(0.145 0 0)`         | `oklch(0.952 0.004 91.4)`  | `#0a0a0a`      | `#f0efec`     |
| `--primary-hover`      | `oklch(0.269 0 0)`         | `oklch(0.869 0.004 56.4)`  | `#262626`      | `#d6d3d1`     |
| `--primary-foreground` | `oklch(1 0 0)`             | `oklch(0.159 0 0)`         | `#ffffff`      | `#0d0d0d`     |
| `--ring`               | `oklch(0.575 0.163 255.5)` | `oklch(0.622 0.161 255.1)` | `#2a78d6`      | `#3987e5`     |
| `--nav-active`         | `oklch(0.575 0.163 255.5)` | `oklch(0.622 0.161 255.1)` | `#2a78d6`      | `#3987e5`     |
| `--link`               | `oklch(0.488 0.217 264.4)` | `oklch(0.809 0.096 251.8)` | `#1d4ed8`      | `#93c5fd`     |

`ring` and `nav-active` share the same blue values. `link` and `info-fg` also share values. The shared link-style button uses `text-primary`.

### Status colors

| CSS token             | Light CSS                  | Dark CSS                   | Light spec hex | Dark spec hex |
| --------------------- | -------------------------- | -------------------------- | -------------- | ------------- |
| `--success-solid`     | `oklch(0.627 0.17 149.2)`  | `oklch(0.723 0.192 149.6)` | `#16a34a`      | `#22c55e`     |
| `--success-fg`        | `oklch(0.527 0.137 150.1)` | `oklch(0.8 0.182 151.7)`   | `#15803d`      | `#4ade80`     |
| `--success-bg`        | `oklch(0.982 0.018 155.8)` | `oklch(0.266 0.063 152.9)` | `#f0fdf4`      | `#052e16`     |
| `--success-border`    | `oklch(0.871 0.136 154.4)` | `oklch(0.448 0.108 151.3)` | `#86efac`      | `#166534`     |
| `--warning-solid`     | `oklch(0.666 0.157 58.3)`  | `oklch(0.769 0.165 70.1)`  | `#d97706`      | `#f59e0b`     |
| `--warning-fg`        | `oklch(0.473 0.125 46.2)`  | `oklch(0.837 0.164 84.4)`  | `#92400e`      | `#fbbf24`     |
| `--warning-fg-strong` | `oklch(0.414 0.105 45.9)`  | `oklch(0.879 0.153 91.6)`  | `#78350f`      | `#fcd34d`     |
| `--warning-bg`        | `oklch(0.987 0.021 95.3)`  | `oklch(0.279 0.074 45.6)`  | `#fffbeb`      | `#451a03`     |
| `--warning-border`    | `oklch(0.902 0.083 79.5)`  | `oklch(0.473 0.125 46.2)`  | `#fcd9a0`      | `#92400e`     |
| `--danger-solid`      | `oklch(0.577 0.215 27.3)`  | `oklch(0.637 0.208 25.3)`  | `#dc2626`      | `#ef4444`     |
| `--danger-fg`         | `oklch(0.505 0.19 27.5)`   | `oklch(0.711 0.166 22.2)`  | `#b91c1c`      | `#f87171`     |
| `--danger-bg`         | `oklch(0.971 0.013 17.4)`  | `oklch(0.258 0.089 26)`    | `#fef2f2`      | `#450a0a`     |
| `--danger-border`     | `oklch(0.885 0.059 18.3)`  | `oklch(0.444 0.161 26.9)`  | `#fecaca`      | `#991b1b`     |
| `--danger-ring`       | `rgba(220, 38, 38, 0.12)`  | `rgba(239, 68, 68, 0.25)`  | —              | —             |
| `--info-solid`        | `oklch(0.575 0.163 255.5)` | `oklch(0.622 0.161 255.1)` | `#2a78d6`      | `#3987e5`     |
| `--info-fg`           | `oklch(0.488 0.217 264.4)` | `oklch(0.809 0.096 251.8)` | `#1d4ed8`      | `#93c5fd`     |
| `--info-bg`           | `oklch(0.97 0.014 254.6)`  | `oklch(0.282 0.087 267.9)` | `#eff6ff`      | `#172554`     |
| `--info-border`       | `oklch(0.882 0.057 254.1)` | `oklch(0.424 0.181 265.6)` | `#bfdbfe`      | `#1e40af`     |
| `--neutral-solid`     | `oklch(0.716 0.009 56.3)`  | `oklch(0.553 0.012 58.1)`  | `#a8a29e`      | `#78716c`     |
| `--neutral-fg`        | `oklch(0.444 0.01 73.6)`   | `oklch(0.869 0.004 56.4)`  | `#57534e`      | `#d6d3d1`     |
| `--neutral-bg`        | `oklch(0.958 0.003 84.6)`  | `oklch(0.255 0.004 106.7)` | `#f2f1ef`      | `#232321`     |
| `--neutral-border`    | `oklch(0.869 0.004 56.4)`  | `oklch(0.347 0.005 106.7)` | `#d6d3d1`      | `#3a3a37`     |

The specification uses `-solid` for a dot, icon or filled control, `-fg` for readable text, and `-bg` with `-border` for tinted badges and callouts. Warning callouts use `warning-fg-strong`. Status text carries the meaning and the specification pairs warnings with an icon.

### Chart colors

| CSS token      | Light CSS                  | Dark CSS                   | Light spec hex | Dark spec hex |
| -------------- | -------------------------- | -------------------------- | -------------- | ------------- |
| `--chart-1`    | `oklch(0.575 0.163 255.5)` | `oklch(0.622 0.161 255.1)` | `#2a78d6`      | `#3987e5`     |
| `--chart-2`    | `oklch(0.671 0.175 40.6)`  | `oklch(0.622 0.173 40.1)`  | `#eb6834`      | `#d95926`     |
| `--chart-3`    | `oklch(0.669 0.141 162.1)` | `oklch(0.621 0.128 163.1)` | `#1baf7a`      | `#199e70`     |
| `--chart-4`    | `oklch(0.764 0.161 75.1)`  | `oklch(0.67 0.143 73.2)`   | `#eda100`      | `#c98500`     |
| `--chart-5`    | `oklch(0.716 0.141 357.4)` | `oklch(0.622 0.171 0.8)`   | `#e87ba4`      | `#d55181`     |
| `--chart-6`    | `oklch(0.529 0.18 142.5)`  | `oklch(0.621 0.207 142.6)` | `#008300`      | `#0ca30c`     |
| `--chart-7`    | `oklch(0.527 0.197 283.4)` | `oklch(0.67 0.145 286.8)`  | `#6250d6`      | `#9085e9`     |
| `--chart-8`    | `oklch(0.623 0.191 24.9)`  | `oklch(0.669 0.159 22.3)`  | `#e34948`      | `#e66767`     |
| `--chart-grid` | `oklch(0.923 0.003 48.7)`  | `oklch(0.292 0.004 106.6)` | `#e7e5e4`      | `#2c2c2a`     |

### Backdrop, shadow and aliases

| Token             | Light CSS                         | Dark CSS                          |
| ----------------- | --------------------------------- | --------------------------------- |
| `--overlay`       | `rgba(10, 10, 10, 0.45)`          | `rgba(0, 0, 0, 0.6)`              |
| `--shadow-menu`   | `0 10px 30px rgba(0, 0, 0, 0.1)`  | `0 10px 30px rgba(0, 0, 0, 0.4)`  |
| `--shadow-dialog` | `0 24px 60px rgba(0, 0, 0, 0.18)` | `0 24px 60px rgba(0, 0, 0, 0.55)` |
| `--shadow-toast`  | `0 10px 30px rgba(0, 0, 0, 0.2)`  | `0 10px 30px rgba(0, 0, 0, 0.5)`  |

| CSS aliases                                                                    | Resolves to                         |
| ------------------------------------------------------------------------------ | ----------------------------------- |
| `--card`, `--popover`, `--sidebar`                                             | `--surface`                         |
| `--card-foreground`, `--popover-foreground`, `--sidebar-foreground`            | `--foreground`                      |
| `--accent`, `--secondary`, `--muted`, `--sidebar-accent`                       | `--chip`                            |
| `--accent-foreground`, `--secondary-foreground`, `--sidebar-accent-foreground` | `--foreground`                      |
| `--destructive`                                                                | `--danger-solid`                    |
| `--sidebar-primary`, `--sidebar-primary-foreground`                            | `--primary`, `--primary-foreground` |
| `--sidebar-border`, `--sidebar-ring`                                           | `--border`, `--ring`                |

### Contrast of the semantic palette

The table gives approximate relative-luminance ratios from the current OKLCH values converted to sRGB. Each listed opaque text/background pair meets the color system's 4.5:1 target. These measurements cover the listed token pairs. Component palettes, alpha layers and interactive states require their own measurements.

| Text on background                      |  Light |    Dark |
| --------------------------------------- | -----: | ------: |
| `--muted-foreground` on `--background`  | 5.10:1 |  6.99:1 |
| `--muted-foreground` on `--surface`     | 5.56:1 |  6.27:1 |
| `--success-fg` on `--success-bg`        | 4.80:1 |  8.55:1 |
| `--warning-fg` on `--warning-bg`        | 6.85:1 |  8.98:1 |
| `--warning-fg-strong` on `--warning-bg` | 8.74:1 | 10.39:1 |
| `--danger-fg` on `--danger-bg`          | 5.93:1 |  5.84:1 |
| `--info-fg` on `--info-bg`              | 6.15:1 |  8.15:1 |
| `--neutral-fg` on `--neutral-bg`        | 6.76:1 | 10.59:1 |
| `--link` on `--surface`                 | 6.71:1 |  9.67:1 |

## Typography, geometry and page layout

| Role                           | Current style                                                                                                                                       |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text and headings              | Self-hosted Nunito variable, normal weights 200–1000, `font-display: swap`. `font-sans` and `font-heading` both resolve to Nunito.                  |
| Wordmark                       | Self-hosted Pacifico 400, `font-logo text-xl text-foreground`.                                                                                      |
| Feature title                  | Typically `text-3xl font-bold`, e.g. Projects, Inventory and Daily Reports.                                                                         |
| Landing and placeholder titles | Landing `text-2xl font-semibold`. Placeholder `text-xl font-semibold`, with a muted `text-sm` message.                                              |
| Dialog title and description   | `text-base font-medium font-heading` and `text-sm text-muted-foreground`.                                                                           |
| Labels and supporting text     | Typically `text-sm font-medium` labels and `text-xs text-muted-foreground` hints.                                                                   |
| Icons and figures              | Lucide, usually `size-4` (16px) in controls. Header utility icons are `size-4.5` (18px). Numeric cells and page counts commonly use `tabular-nums`. |

The base radius is `0.625rem`. At a 16px root, the radius scale is `sm` 6px, `md` 8px, `lg` 10px, `xl` 14px, `2xl` 18px, `3xl` 22px and `4xl` 26px. Badges and avatars use full rounding.

- The panel header has a card-colored surface with `px-16 py-8`. The wordmark and project context controls sit at opposite ends and can wrap. The header groups the project filter, avatar, notifications and theme toggle. The vertical separator hides below `md`. The nav and breadcrumb share the `px-16` inset, and the breadcrumb uses `py-3`.
- Feature pages commonly use `main.px-16`, a title and right-side toolbar, then a card with `mt-6 rounded-xl bg-card px-3 py-5`. Some report views use `p-8` and centered muted text for missing selection. Summary tiles use `rounded-lg border border-border p-3`, muted labels and larger semibold values.
- Tables scroll horizontally within their wrapper. Forms typically start in one column and use `sm:grid-cols-2` for roomier layouts. Menus and header groups wrap where their classes allow it. The panel's outer inset is fixed at `px-16` across breakpoints.
- The report sheet toolbar wraps around a project filter, the available edit actions and the Well, Section and Report pickers. Picker labels use muted text and selected values inherit foreground. Missing project, loading, request failure and no daily reports each get a centered message card. The loaded report uses the standard table card.

## Buttons and action hierarchy

All variants share centered inline flex, a transparent border, padding-box clipping, rounded-lg corners, medium text, no wrapping or text selection, and `transition-all`. The keyboard focus uses a `border-ring` border and a 3px `ring-ring/50` halo. Pressing a button without `aria-haspopup` moves it down 1px. Disabled buttons ignore pointer input and display at 50% opacity. `aria-invalid` applies a destructive border and a 3px destructive ring at 20% opacity. In dark mode the invalid border is 50% and the ring is 40%.

| Variant       | Rest                                                                 | Hover and expanded                                                                                                                                  |
| ------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default`     | `bg-primary text-primary-foreground`                                 | Hover uses `bg-primary/80`.                                                                                                                         |
| `outline`     | `border-border bg-background`. Dark uses `border-input bg-input/30`. | Hover and expanded use muted fill and foreground text. Dark hover uses `bg-input/50`.                                                               |
| `secondary`   | `bg-secondary text-secondary-foreground`                             | Hover mixes 5% foreground into secondary in OKLCH. Expanded uses secondary fill and text.                                                           |
| `ghost`       | Transparent                                                          | Hover and expanded use muted fill and foreground text. Dark hover uses `bg-muted/50`.                                                               |
| `destructive` | `bg-destructive/10 text-destructive`. Dark fill is 20%.              | Hover fill is 20% in light and 30% in dark. Keyboard focus uses a destructive border at 40% and a destructive ring at 20% in light and 40% in dark. |
| `link`        | `text-primary` with 4px underline offset                             | Hover adds the underline.                                                                                                                           |

| Size                                    | Box                                      | Text and icon                           |
| --------------------------------------- | ---------------------------------------- | --------------------------------------- |
| `xs`                                    | 24px high, 8px side padding and 4px gap  | 12px text and 12px icon                 |
| `sm`                                    | 28px high, 10px side padding and 4px gap | 0.8rem text and 14px icon               |
| `default`                               | 32px high, 10px side padding and 6px gap | 14px text and 16px icon                 |
| `lg`                                    | 36px high, 10px side padding and 6px gap | 14px text and 16px icon                 |
| `icon-xs`, `icon-sm`, `icon`, `icon-lg` | 24px, 28px, 32px and 36px square         | 12px icon for `icon-xs`, 16px otherwise |

An unstyled Lucide SVG inherits the shared icon size. `data-icon="inline-start"` and `data-icon="inline-end"` tighten the adjoining padding. The `xs`, `sm`, `icon-xs` and `icon-sm` sizes use radius caps of 10px or 12px, with `rounded-lg` inside button groups.

- Page create buttons commonly override the height to 40px using `h-10 px-4` and pair a leading Plus icon with “New …”. The Projects create trigger also sets `text-card`. Page controls like Archive projects and the page-level project filter use an outline button with `h-10 border-0 bg-card`. The archive count uses a muted rounded-md pill.
- The row action menu uses a ghost `icon-sm` ellipsis with an accessible label, an end-aligned popup, text and a leading icon per action, and a separated destructive command. Edit and delete dialogs live outside the menu so the popup can close while the dialog remains mounted. Confirmation actions use outline Cancel and destructive Delete. The pending button disables and its label becomes “Deleting…”.
- The header project filter is a 40px outline button with input styling, a muted Folder icon and truncating text. Its width is 192px, increasing to 256px at `sm`. The popup follows trigger width. The page version has an end-aligned 256px popup. The report picker uses a 40px card-colored control with a borderless trigger.
- The salt selector groups buttons in a fieldset with a screen-reader label. The selected salt uses the default filled style and `aria-pressed=true`. The remaining buttons use outline.

## Forms and pickers

| Control     | Current design and interaction                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Input       | Full-width 36px field with rounded-md corners, `border-input`, transparent fill, `shadow-xs`, muted placeholder, and `bg-input/30` in dark. Text goes from `text-base` to `text-sm` at `md`. The primitive suppresses the outline and has no explicit focus-visible ring class.                                                                                                                                                                                                                                      |
| Textarea    | Rounded-lg, content-sized, 64px minimum height, the same base border and dark fill. Focus adds the ring border and 3px ring. Disabled uses 50% opacity and a tinted input background.                                                                                                                                                                                                                                                                                                                                |
| Select      | 36px rounded-md trigger, muted ChevronDown and 3px focus ring. The popup follows anchor width with a 144px minimum and scrolls within available height. Items highlight with `bg-muted`, show a right-hand checkmark when selected, and dim to 50% when disabled.                                                                                                                                                                                                                                                    |
| Input Group | 32px rounded-lg bordered wrapper by default. It owns border and ring feedback while the inner control drops its border, shadow and ring. Addons support inline and block placement, and clicking a non-button part of the addon forwards focus to the input.                                                                                                                                                                                                                                                         |
| Combobox    | Search uses Input Group with optional ChevronDown and clear X. It suppresses the group focus ring while typing. The group supplies invalid styling. The popup is anchor-sized, with a default minimum of anchor width plus 28px, and contains a scrollable list. Highlighted items use accent colors and selected items have a checkmark. Empty copy is centered and muted. Optional removable chips use muted fill, compact rounded-sm geometry and a remove button that changes from 50% to full opacity on hover. |
| Date picker | 36px input-style popover trigger with Calendar icon, muted empty copy, keyboard focus ring and invalid ring. The 36px shortcut button fills today's date. The calendar popover opens above and matches the trigger width. A selection closes it.                                                                                                                                                                                                                                                                     |
| Calendar    | 28px base cell size and rounded-md radius. Ghost buttons navigate months and select days. Today uses muted fill. The selected day and range endpoints use primary fill and primary-foreground text. Range interiors use muted fill and outside days use muted text. Keyboard-focused days get the 3px ring.                                                                                                                                                                                                          |

Inputs, Select and Textarea apply `aria-invalid:border-destructive`, `ring-3` and `ring-destructive/20`, with `border-destructive/50` and `ring-destructive/40` in dark. Input Group applies the invalid state to the wrapper. DatePicker uses `ring-destructive/20` in both modes. Forms pair labels with inputs, use muted `text-xs` hints, and display validation and request errors as `text-sm text-destructive`. Submit actions disable and show pending copy while saving.

## Navigation, overlays and motion

| Component                  | Current visual and interactive pattern                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Top navigation             | 36px high triggers with 16px leading icons and 12px chevrons. Hover and focus use `bg-muted`. The open trigger uses `bg-muted/50` at rest and full muted fill on hover. The active section has muted fill and a 2px `bg-blue-500` line. The chevron rotates 180° in 300ms. The popup has 8px offset, rounded-lg corners, `bg-popover`, standard `shadow` and `ring-foreground/10`. Position and panel transitions use 350ms and `cubic-bezier(0.22,1,0.36,1)`. The current subpage is passed as `active`. The link's `data-active:bg-` class is incomplete, so the declared active color styles only take effect on hover and focus. |
| Breadcrumb                 | Wrapped muted `text-sm` links, 14px chevron separators, `hover:text-foreground` and a foreground current-page label with `aria-current="page"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Dialog                     | Fixed centered portal at `z-50`, 16px viewport padding, `bg-black/10` backdrop with `backdrop-blur-xs` where supported, a 672px default maximum width and 448px for project Delete. The popup uses rounded-xl, `bg-popover`, `shadow-lg` and `ring-foreground/10`. Header and footer use 16px horizontal padding. The top-right close is a ghost icon button with screen-reader text. The default footer reverses the action stack on small viewports and right-aligns a row from `sm`. The project form and deletion confirmation explicitly use a row.                                                                             |
| Dropdown                   | Portal at `z-50`, 4px offset, anchor-width with 128px minimum, rounded-lg, `bg-popover`, `p-1`, `shadow-md` and a subtle foreground ring. Submenus use `shadow-lg` and a 96px minimum. Focused items use accent fill and text. Destructive items keep destructive text and use 10% destructive fill on focus, 20% in dark. Disabled items dim to 50%. Separators are 1px `bg-border` lines. Both menu levels use 100ms fade, zoom and directional open motion.                                                                                                                                                                       |
| Popover                    | Portal at `z-50`, default 288px width and 4px offset. Rounded-lg panel uses popover colors, `p-2.5`, `shadow-md` and `ring-foreground/10`. Open and close use 100ms fade and zoom with a directional slide on open.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Select and combobox popups | Rounded-lg popover colors, `shadow-md` and a 1px low-opacity foreground ring. Select is layered at `z-[60]` above a dialog. Combobox defaults to `z-50` with a 6px bottom offset.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Toast                      | Fixed at the bottom with 16px insets on small screens and bottom-right placement from `sm`, max width 384px and `z-100`. The stack uses rounded-2xl cards, a border, popover colors, `shadow-lg`, 16px internal padding and a 3px focus ring. Close is a ghost X with an enlarged hit area and muted-to-foreground hover. An optional action uses a small outline button. Success, info, warning, error and loading have distinct Lucide icons. The error icon uses `text-destructive` and the loading icon spins.                                                                                                                   |
| Avatar and separator       | Circular avatars are 24px, 32px and 40px. Fallback initials are centered in a muted circle. Optional avatar badge uses primary colors with a background-colored ring. A separator is a 1px `bg-border` rule in either orientation.                                                                                                                                                                                                                                                                                                                                                                                                   |

## Tables, feedback and badges

- Shared tables use a full-width, horizontally scrollable wrapper and `text-sm`. Column headings are 40px high with `text-xs font-medium tracking-wider uppercase text-muted-foreground`. Cells use 8px padding and keep contents on one line by default. Rows use `border-divider` and transition their colors. Hover and rows containing an expanded control use `bg-muted/50`. `data-state="selected"` uses full `bg-muted`. The last body row drops its border, and the footer uses muted fill at 50% with medium weight.
- CRUD lists commonly show skeleton rows in the table during initial loading and muted text spanning the table for empty results. Skeletons are rounded-md, use `bg-muted` and pulse. The Projects loading wrapper announces its status to screen readers. Fetch errors show destructive text with an outline “Try again” button. Pagination has a divider, muted item count, rows-per-page select, tabular page numbers and four labeled outline icon buttons that disable at page boundaries.
- Inventory uses two-level headers, a 2px `border-foreground/40` rule at the start of each column group, center-aligned tabular numbers and tinted Daily Received and Daily Used cells. Report and hydraulics tables use muted text for computed cells. Sections use a ghost drag handle with grab and grabbing cursors and a transparent hover background. A dragged row moves up a stacking layer and drops to 80% opacity. The table supports keyboard sorting and constrains dragging vertically.

Status and product-kind badges share a compact text pill with `rounded-full px-2.5 py-0.5 text-xs font-medium`. Status labels are capitalized. The current pills use flat fills and text. The table shows the exact Tailwind color utilities by theme.

| Badge       | Light fill and text               | Dark fill and text                   |
| ----------- | --------------------------------- | ------------------------------------ |
| Active      | `bg-emerald-100 text-emerald-800` | `bg-emerald-400/15 text-emerald-300` |
| Inactive    | `bg-slate-200 text-slate-700`     | `bg-slate-400/15 text-slate-300`     |
| Archived    | `bg-violet-100 text-violet-800`   | `bg-violet-400/15 text-violet-300`   |
| Planned     | `bg-sky-100 text-sky-800`         | `bg-sky-400/15 text-sky-300`         |
| Completed   | `bg-indigo-100 text-indigo-800`   | `bg-indigo-400/15 text-indigo-300`   |
| Suspended   | `bg-amber-100 text-amber-800`     | `bg-amber-400/15 text-amber-300`     |
| Bulk        | `bg-teal-100 text-teal-800`       | `bg-teal-400/15 text-teal-300`       |
| Dimensional | `bg-pink-100 text-pink-800`       | `bg-pink-400/15 text-pink-300`       |
| Equipment   | `bg-orange-100 text-orange-800`   | `bg-orange-400/15 text-orange-300`   |

### Differences from the color specification

| Area                      | Color specification                                                                                                                                                                                                                                                                    | Current source                                                                                                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Buttons                   | Default hover is `primary-hover`. Destructive is solid with `danger-fg` hover.                                                                                                                                                                                                         | Default hover uses `primary/80`. Destructive uses the translucent tint and destructive text listed above.                                                                           |
| Field errors              | `danger-solid` border, 3px `danger-ring` and `danger-fg` text.                                                                                                                                                                                                                         | Inputs use the `destructive` alias and utility opacity modifiers. Most validation copy uses `text-destructive`.                                                                     |
| Status pills and callouts | Shared semantic mapping with tinted background, border and text. The spec maps Active, Submitted and Balanced to success, Archived, Suspended, Draft and Custom to warning, and Planned, Completed and version chips to neutral. It defines danger for failures and info for guidance. | Projects and wells share `StatusBadge` and its domain-specific color map. Features render inline feedback and metric tiles. The shared UI directory has no Alert/Callout primitive. |
| Top navigation            | Chip fill and 2px `nav-active` line.                                                                                                                                                                                                                                                   | The fill is `muted`, an alias of chip. The line uses `blue-500`.                                                                                                                    |
| Table rows                | `surface-subtle` hover and `chip` selected fill.                                                                                                                                                                                                                                       | Hover is `muted/50`. The selected fill is `muted`, an alias of chip.                                                                                                                |
| Overlays                  | `overlay` with `shadow-dialog`, plus `shadow-menu` and `shadow-toast`.                                                                                                                                                                                                                 | Dialog backdrop uses `black/10` with optional blur. Dialog and toast use `shadow-lg`. Dropdown uses `shadow-md` at the root and `shadow-lg` in submenus.                            |

Seven web component files use direct Tailwind palette classes. The navbar, dialog, status badge and product-kind badge are documented above. Inventory tints Daily Received and Daily Used with `bg-amber-100/70 dark:bg-amber-400/10`. Volume Accounting uses `text-emerald-600 dark:text-emerald-400` for Balanced and `text-amber-600 dark:text-amber-400` for Gain. Hole Cleaning uses those same pairs for Good and Poor. Loss and Not cleaning use `text-destructive`. These classes record the current design. The color specification calls for semantic tokens when styling components.

## Printed Daily Report and Inventory

- The export uses A4 portrait with a white sheet, black text and an Arial baseline of `6.35pt / 1.05`. The page width is 210mm and the report cover sheet has a 297mm minimum height. Report pages have zero page margins and inventory and continuation pages use `15mm 0` page margins. Inventory and continuation sections start on a new page.

- Print tables use fixed column widths and collapsed borders. The three rule weights are `0.18mm solid #353535` for cells, `0.42mm solid #000` for dividers and `0.65mm solid #000` for frames. The main report splits its body into 58.55% and 41.45% columns. Inventory table headers use bold 7.4pt Times New Roman, and inventory and continuation rows stay together across page breaks. The screen preview uses a `#e8e8e8` canvas and `0 1mm 4mm #0002` sheet shadow.
