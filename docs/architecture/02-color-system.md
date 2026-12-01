# Color System

A portable light/dark color specification for data-oriented web applications.
Copy it together with [UI/UX Patterns](03-ui-ux.md). Token roles are independent
of application names, domain statuses, repository paths and UI frameworks.
The OKLCH columns define the baseline; hex values preserve the original reference
palette and should not be treated as exact equivalents after color conversion.

## Adoption

1. Define the baseline values as CSS custom properties or equivalent theme tokens.
2. Override those same properties under the dark-theme selector.
3. Bind framework utilities or shared component styles to the semantic roles.
4. Centralize any brand or status overrides and keep foreground/background pairs.
5. Recheck contrast in actual rendered states after changing values or opacity.

Keep palette ownership in one theme source. Components consume role names rather
than choosing unrelated colors. Tailwind's CSS-first theme aliases are one binding
option; plain CSS, design tokens and other styling systems can use the same roles.
A framework's dark selector must follow the application's chosen theme mechanism.
Shadows should remain theme-overridable at runtime.

## Color tokens

### Surfaces, text and borders

| CSS token                | Light CSS                  | Dark CSS                   | Light reference hex | Dark reference hex |
| ------------------------ | -------------------------- | -------------------------- | ------------------- | ------------------ |
| `--background`           | `oklch(0.97 0.001 106.4)`  | `oklch(0.159 0 0)`         | `#f5f5f4`           | `#0d0d0d`          |
| `--surface`              | `oklch(1 0 0)`             | `oklch(0.217 0.002 106.6)` | `#ffffff`           | `#1a1a19`          |
| `--surface-subtle`       | `oklch(0.985 0.001 106.4)` | `oklch(0.195 0.002 106.6)` | `#fafaf9`           | `#151514`          |
| `--foreground`           | `oklch(0.145 0 0)`         | `oklch(0.952 0.004 91.4)`  | `#0a0a0a`           | `#f0efec`          |
| `--foreground-secondary` | `oklch(0.374 0.009 67.6)`  | `oklch(0.812 0.015 102.5)` | `#44403c`           | `#c3c2b7`          |
| `--muted-foreground`     | `oklch(0.518 0.009 80.7)`  | `oklch(0.689 0.01 93.6)`   | `#6b6863`           | `#9d9b94`          |
| `--border`               | `oklch(0.923 0.003 48.7)`  | `oklch(0.292 0.004 106.6)` | `#e7e5e4`           | `#2c2c2a`          |
| `--divider`              | `oklch(0.949 0.003 84.6)`  | `oklch(0.26 0.004 106.7)`  | `#efeeec`           | `#242422`          |
| `--input`                | `oklch(0.869 0.004 56.4)`  | `oklch(0.347 0.005 106.7)` | `#d6d3d1`           | `#3a3a37`          |
| `--chip`                 | `oklch(0.958 0.003 84.6)`  | `oklch(0.255 0.004 106.7)` | `#f2f1ef`           | `#232321`          |

Use `background` for the canvas, `surface` for white or dark cards and popups, `surface-subtle` for a lightly differentiated surface, and `chip` for muted fills and selected states. `foreground` is the primary reading color. `foreground-secondary` is the mid-emphasis tier and `muted-foreground` is used for hints, placeholders, secondary metadata and table headings. `border`, `divider` and `input` provide container, row and control boundaries.

### Interactive colors

| CSS token              | Light CSS                  | Dark CSS                   | Light reference hex | Dark reference hex |
| ---------------------- | -------------------------- | -------------------------- | ------------------- | ------------------ |
| `--primary`            | `oklch(0.145 0 0)`         | `oklch(0.952 0.004 91.4)`  | `#0a0a0a`           | `#f0efec`          |
| `--primary-hover`      | `oklch(0.269 0 0)`         | `oklch(0.869 0.004 56.4)`  | `#262626`           | `#d6d3d1`          |
| `--primary-foreground` | `oklch(1 0 0)`             | `oklch(0.159 0 0)`         | `#ffffff`           | `#0d0d0d`          |
| `--ring`               | `oklch(0.575 0.163 255.5)` | `oklch(0.622 0.161 255.1)` | `#2a78d6`           | `#3987e5`          |
| `--nav-active`         | `oklch(0.575 0.163 255.5)` | `oklch(0.622 0.161 255.1)` | `#2a78d6`           | `#3987e5`          |
| `--link`               | `oklch(0.488 0.217 264.4)` | `oklch(0.809 0.096 251.8)` | `#1d4ed8`           | `#93c5fd`          |

`ring` and `nav-active` share the same blue values. `link` and `info-fg` also share values. The shared link-style button uses `text-primary`.

### Status colors

| CSS token             | Light CSS                  | Dark CSS                   | Light reference hex | Dark reference hex |
| --------------------- | -------------------------- | -------------------------- | ------------------- | ------------------ |
| `--success-solid`     | `oklch(0.627 0.17 149.2)`  | `oklch(0.723 0.192 149.6)` | `#16a34a`           | `#22c55e`          |
| `--success-fg`        | `oklch(0.527 0.137 150.1)` | `oklch(0.8 0.182 151.7)`   | `#15803d`           | `#4ade80`          |
| `--success-bg`        | `oklch(0.982 0.018 155.8)` | `oklch(0.266 0.063 152.9)` | `#f0fdf4`           | `#052e16`          |
| `--success-border`    | `oklch(0.871 0.136 154.4)` | `oklch(0.448 0.108 151.3)` | `#86efac`           | `#166534`          |
| `--warning-solid`     | `oklch(0.666 0.157 58.3)`  | `oklch(0.769 0.165 70.1)`  | `#d97706`           | `#f59e0b`          |
| `--warning-fg`        | `oklch(0.473 0.125 46.2)`  | `oklch(0.837 0.164 84.4)`  | `#92400e`           | `#fbbf24`          |
| `--warning-fg-strong` | `oklch(0.414 0.105 45.9)`  | `oklch(0.879 0.153 91.6)`  | `#78350f`           | `#fcd34d`          |
| `--warning-bg`        | `oklch(0.987 0.021 95.3)`  | `oklch(0.279 0.074 45.6)`  | `#fffbeb`           | `#451a03`          |
| `--warning-border`    | `oklch(0.902 0.083 79.5)`  | `oklch(0.473 0.125 46.2)`  | `#fcd9a0`           | `#92400e`          |
| `--danger-solid`      | `oklch(0.577 0.215 27.3)`  | `oklch(0.637 0.208 25.3)`  | `#dc2626`           | `#ef4444`          |
| `--danger-fg`         | `oklch(0.505 0.19 27.5)`   | `oklch(0.711 0.166 22.2)`  | `#b91c1c`           | `#f87171`          |
| `--danger-bg`         | `oklch(0.971 0.013 17.4)`  | `oklch(0.258 0.089 26)`    | `#fef2f2`           | `#450a0a`          |
| `--danger-border`     | `oklch(0.885 0.059 18.3)`  | `oklch(0.444 0.161 26.9)`  | `#fecaca`           | `#991b1b`          |
| `--danger-ring`       | `rgba(220, 38, 38, 0.12)`  | `rgba(239, 68, 68, 0.25)`  | —                   | —                  |
| `--info-solid`        | `oklch(0.575 0.163 255.5)` | `oklch(0.622 0.161 255.1)` | `#2a78d6`           | `#3987e5`          |
| `--info-fg`           | `oklch(0.488 0.217 264.4)` | `oklch(0.809 0.096 251.8)` | `#1d4ed8`           | `#93c5fd`          |
| `--info-bg`           | `oklch(0.97 0.014 254.6)`  | `oklch(0.282 0.087 267.9)` | `#eff6ff`           | `#172554`          |
| `--info-border`       | `oklch(0.882 0.057 254.1)` | `oklch(0.424 0.181 265.6)` | `#bfdbfe`           | `#1e40af`          |
| `--neutral-solid`     | `oklch(0.716 0.009 56.3)`  | `oklch(0.553 0.012 58.1)`  | `#a8a29e`           | `#78716c`          |
| `--neutral-fg`        | `oklch(0.444 0.01 73.6)`   | `oklch(0.869 0.004 56.4)`  | `#57534e`           | `#d6d3d1`          |
| `--neutral-bg`        | `oklch(0.958 0.003 84.6)`  | `oklch(0.255 0.004 106.7)` | `#f2f1ef`           | `#232321`          |
| `--neutral-border`    | `oklch(0.869 0.004 56.4)`  | `oklch(0.347 0.005 106.7)` | `#d6d3d1`           | `#3a3a37`          |

The specification uses `-solid` for a dot, icon or filled control, `-fg` for readable text, and `-bg` with `-border` for tinted badges and callouts. Warning callouts use `warning-fg-strong`. Status text carries the meaning and the specification pairs warnings with an icon.

### Chart colors

| CSS token      | Light CSS                  | Dark CSS                   | Light reference hex | Dark reference hex |
| -------------- | -------------------------- | -------------------------- | ------------------- | ------------------ |
| `--chart-1`    | `oklch(0.575 0.163 255.5)` | `oklch(0.622 0.161 255.1)` | `#2a78d6`           | `#3987e5`          |
| `--chart-2`    | `oklch(0.671 0.175 40.6)`  | `oklch(0.622 0.173 40.1)`  | `#eb6834`           | `#d95926`          |
| `--chart-3`    | `oklch(0.669 0.141 162.1)` | `oklch(0.621 0.128 163.1)` | `#1baf7a`           | `#199e70`          |
| `--chart-4`    | `oklch(0.764 0.161 75.1)`  | `oklch(0.67 0.143 73.2)`   | `#eda100`           | `#c98500`          |
| `--chart-5`    | `oklch(0.716 0.141 357.4)` | `oklch(0.622 0.171 0.8)`   | `#e87ba4`           | `#d55181`          |
| `--chart-6`    | `oklch(0.529 0.18 142.5)`  | `oklch(0.621 0.207 142.6)` | `#008300`           | `#0ca30c`          |
| `--chart-7`    | `oklch(0.527 0.197 283.4)` | `oklch(0.67 0.145 286.8)`  | `#6250d6`           | `#9085e9`          |
| `--chart-8`    | `oklch(0.623 0.191 24.9)`  | `oklch(0.669 0.159 22.3)`  | `#e34948`           | `#e66767`          |
| `--chart-grid` | `oklch(0.923 0.003 48.7)`  | `oklch(0.292 0.004 106.6)` | `#e7e5e4`           | `#2c2c2a`          |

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

The table gives approximate relative-luminance ratios from the baseline OKLCH values converted to sRGB. Use these historical estimates as guidance, not as a contrast verification of a consuming application. These measurements cover the listed token pairs. Component palettes, alpha layers and interactive states require their own measurements.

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

## Component color contracts

| Component or state          | Token contract                                                      |
| --------------------------- | ------------------------------------------------------------------- |
| Primary action              | primary fill, primary-foreground text, primary-hover on hover       |
| Secondary/active navigation | chip fill and foreground text                                       |
| Reading text and metadata   | foreground, foreground-secondary and muted-foreground               |
| Field boundary              | input; ring for visible keyboard focus                              |
| Error feedback              | danger foreground/background/border with readable error copy        |
| Informational message       | info foreground/background/border                                   |
| Table                       | divider boundaries; surface-subtle hover; chip selected fill        |
| Popup                       | popover paired with popover-foreground and a menu shadow            |
| Backdrop                    | overlay; opacity may be overridden in the local application profile |

Some UI libraries use aliases such as card, muted, accent and destructive.
Bind them using the alias table above. If a library uses primary/80 instead of
primary-hover, or a translucent destructive fill instead of a solid one, record
that choice locally; a declared token is not evidence that a component uses it.
Use theme-aware foreground pairs instead of forcing white text in every theme.

## Status and category colors

Choose status colors by business meaning. Success, warning, danger, information
and neutral are the reusable semantic roles; business labels belong to each
consuming application's mapping. Always include a readable label or icon so
color is not the only distinction. Category colors are categorical and need not
imply success or failure.

Optional reference accent families for flat pills are listed below. These are
Tailwind examples; other stacks should define equivalent named category tokens.
The alpha fills in dark mode must be checked against the actual surface.

| Family  | Light fill / text         | Dark fill / text                 |
| ------- | ------------------------- | -------------------------------- |
| Emerald | emerald-100 / emerald-800 | emerald-400 at 15% / emerald-300 |
| Slate   | slate-200 / slate-700     | slate-400 at 15% / slate-300     |
| Sky     | sky-100 / sky-800         | sky-400 at 15% / sky-300         |
| Indigo  | indigo-100 / indigo-800   | indigo-400 at 15% / indigo-300   |
| Amber   | amber-100 / amber-800     | amber-400 at 15% / amber-300     |
| Teal    | teal-100 / teal-800       | teal-400 at 15% / teal-300       |
| Pink    | pink-100 / pink-800       | pink-400 at 15% / pink-300       |
| Orange  | orange-100 / orange-800   | orange-400 at 15% / orange-300   |

## Customization boundaries

Change theme values centrally. Preserve the distinction between canvas, surface,
subtle surface, boundary and text tiers. Keep chart series distinct and pair them
with labels or other cues. Confirm normal, hover, focus, invalid, disabled and
selected appearances in both themes. Keep application-specific vocabulary,
source paths and exceptions in a separate local adoption document.
