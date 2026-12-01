# UI/UX Patterns

A reusable visual and interaction specification for data-oriented web applications.
Copy this document together with [Color System](02-color-system.md). Neither file
requires a particular project name, business model, repository layout or router.
Measurements below define the default design profile, not proof that a consuming
application already implements every pattern.

## Adoption and ownership

1. Define the color tokens and light/dark themes from the color specification.
2. Assign one shared owner for typography, page gutters, controls and overlays.
3. Implement or configure shared primitives before composing feature pages.
4. Map the application's actual fields, statuses and permissions to these patterns.
5. Record local overrides in the consuming project's own design overview.

Use shared components for repeated behavior and styling. Keep API calls, domain
validation and routing in their respective application layers. A visual example
must not introduce business fields, routes or services into another project.
React with shadcn, Base UI and Tailwind is one supported implementation approach;
other stacks can implement the same sizes, colors and interaction contract.
Utility classes in this document are examples, not required dependencies.

## Typography and geometry

Use a self-hosted variable sans-serif font; Nunito is the default profile.
Use font-display swap and antialiased rendering. A decorative wordmark font is
optional and must remain separate from reading text. Choose a font with suitable
glyph coverage when adapting to another language.

| Role                              | Size | Weight          |
| --------------------------------- | ---- | --------------- |
| Page title                        | 30px | 700             |
| Section or empty-state title      | 20px | 600             |
| Dialog title                      | 16px | 500             |
| Body, table text and field labels | 14px | 400; labels 500 |
| Hints, metadata and pills         | 12px | 400; pills 500  |
| Navigation group label            | 11px | 500             |

Base radius: 10px. Radius scale: 6, 8, 10, 14, 18, 22 and 26px.
Inputs use 8px; buttons 10px; cards/dialogs 14px; pills/avatars full rounding.
Use 16px icons in controls and 18px icons for prominent utility actions.
Use tabular numerals for quantities, money and page counts.

## Layout and responsive behavior

The application shell owns page gutters: 16px on mobile, 32px on small screens,
64px on desktop. In the Tailwind profile, small starts at 640px and desktop at
1024px. Pages must not add duplicate gutters or compensate with negative margins.
Use min-width: 0 on flexible content containers.

Place the page title and actions on one wrapping row, aligned to the center.
Start page content 24px below the heading row. Use 16px gaps in form grids,
6px label/control gaps and 8px gaps between related toolbar actions.
Summary cards use muted labels and larger semibold values. A list card uses
surface fill, 14px rounding, 12px horizontal and 20px vertical padding.

Allow toolbars to wrap and forms to collapse to one column. Put horizontal
scrolling on a table wrapper rather than on the whole page. Long labels should
wrap or truncate deliberately, with their full meaning available to the user.
Use logical start/end positioning when supporting right-to-left layouts.

## Buttons and action hierarchy

| Variant     | Use                                             |
| ----------- | ----------------------------------------------- |
| Primary     | The main action for a page or form              |
| Outline     | Cancel, secondary actions and pagination        |
| Ghost       | Low-emphasis and icon-only actions              |
| Destructive | Explicit deletion or another destructive action |
| Link        | Inline navigation or a text action              |

Buttons use 14px medium text, centered content and consistent icon gaps.
Compact controls may be 24, 28 or 32px high; page/form actions are 40px.
Secondary controls next to a page title can use a borderless surface fill.
Primary controls use the paired primary/primary-foreground tokens in both themes.

Keep keyboard focus visible with a ring-colored border and a 3px focus halo.
Disabled controls dim and reject input. A pending action changes its label and
prevents duplicate submission. A subtle 1px press movement is optional for action
buttons; avoid moving popup triggers. Respect reduced-motion preferences.

## Form controls and validation

Inputs and selects share 36px height, 8px rounding, 10px horizontal padding,
an input-colored border, subtle shadow and a transparent or theme-tinted fill.
Labels remain visible; placeholders provide short examples and never replace a
label. Choose examples from the consuming application's own domain.

Use one form column on narrow screens and two from the small breakpoint where
fields remain readable. Textareas start at 64px and grow with content when useful.
Keep hints at 12px muted text. Associate labels and error descriptions with their
controls. Invalid states use a destructive border/ring plus readable error copy.
Show request errors at form level and field errors beside their fields.

Selects display the selected label and show a checkmark in the menu. Menu options
are at least 40px high in this profile. Highlight, disabled and selected states
must remain distinguishable. Searchable comboboxes are optional for large lists;
a normal select is suitable for short fixed lists. Empty searches need clear copy.
Do not silently clear a selection when a request fails.

## Date selection

Use a calendar inside a popover opened by an input-style button. The shadcn
Calendar pattern composes React DayPicker with a Popover. Show a field-specific
placeholder until a date is selected. Offer month/year navigation and optional
Today and Clear actions. Selecting a day closes the popup and restores focus.

Separate display formatting, calendar system and storage format. Choose locale
and calendar according to the application, rather than the language of this
specification. For date-only API values, serialize local year/month/day as
YYYY-MM-DD; converting through UTC can shift the calendar day. Apply actual
business constraints in validation, including relationships between date fields.

## Dialogs and confirmation

Center dialogs inside a fixed flex wrapper with 16px viewport padding. Avoid
translate-based centering when animation also owns the transform. Use a 672px
maximum width for ordinary forms and about 448px for short confirmations.
Bound height to the viewport and allow scrolling without losing actions.

Header, body and footer each own 16px horizontal padding. Header title/description
gap is 2px, section gap is 16px. Use an untinted footer with actions aligned to
the end; stack actions on small screens if they do not fit. Avoid negative margins.

Provide an accessible title, description and close control. Trap focus while
open and return it to the trigger on close. Keep menu-launched dialogs outside
the menu subtree so closing the menu cannot destroy the dialog.
During a non-cancellable save/delete request, prevent dismissal and duplicate
submission. On failure preserve entered values and show a recoverable error.
Deletion confirmations identify the affected record and explain permanence.

## Navigation, overlays and motion

Choose a sidebar or top navigation according to the application. Both share
consistent typography, icon sizing and active/hover/focus behavior. Active state
uses a muted fill and stronger text; an accent line is optional, not required.
Breadcrumbs use 14px muted links, clear separators and an accessible current page.

| Layer                           | Default geometry and behavior                              |
| ------------------------------- | ---------------------------------------------------------- |
| Dialog                          | Layer 50; viewport padding, rounded panel, backdrop        |
| Dropdown                        | 4px offset; at least 128px wide; 4px panel padding         |
| Popover                         | 4px offset; 288px default width or content-dependent width |
| Select/calendar inside a dialog | Layer 60, above the dialog                                 |
| Toast                           | Above overlays; 16px screen inset, up to 384px wide        |

Coordinate layering centrally; a popup must remain operable inside another
overlay. Menus and popovers use rounded panels, popover colors, subtle rings and
appropriate menu shadows. Position them within available viewport space.
Use brief fade/zoom transitions (about 100ms) for small popups. Larger navigation
transitions can use 300–350ms. Avoid depending on motion to communicate state.

## Tables, pagination and feedback

Default table text is 14px. Headers are 40px high with medium text and 8px
horizontal padding. Comfortable list rows are 68px high. Center numeric/date
columns where suitable, align descriptive text to the start and actions to the
end. Use dividers, a subtle hover fill and a chip-colored selected fill.
Uppercase muted headers are an optional compact variant, not a second default.

Preserve header and column geometry during loading; ten skeleton rows are the
default list placeholder. Announce loading state. Distinguish an empty dataset,
no filter matches, a missing prerequisite and a failed request. Offer a useful
next step, clear-filters action or retry as appropriate.

Pagination uses a divider and 20px top spacing. Place total at the start and
rows-per-page, page count and first/previous/next/last controls at the end.
Allow wrapping. Default page sizes are 10, 20, 30, 40 and 50. Disable controls at
boundaries; when page size changes, return to the first page. If deletion removes
the last item on a page, move to the last valid page.

Pills use full rounding, 10px horizontal and 2px vertical padding, 12px medium
text and flat fills. Define business-status mappings in the application rather
than assuming a fixed status vocabulary. See [Color System](02-color-system.md).

Toasts use a distinct icon and text for success, information, warning, error and
loading. Show a close action and an optional meaningful follow-up action. Keep
validation errors in the form as well; a temporary toast is insufficient there.

## Optional dense reports, drag and print

For spreadsheet-like reports, use grouped headers, fixed column structure and
centered tabular values. A heavier 2px boundary can separate column groups.
Use a documented fill to distinguish editable values from calculated ones.
Drag interactions need keyboard equivalents, visible handles and focus feedback.

Printed output is a separate profile: explicit paper size, white background,
black text, fixed column widths, collapsed borders and intentional page breaks.
Keep rows together across breaks. Screen typography and padding must not be
copied blindly into print. One compact A4 reference uses 0.18mm cell rules,
0.42mm dividers and 0.65mm frames; treat those as optional report-specific values.
Choose print font sizes for the content and verify rendered pages for readability.

## Review when adopting

Review representative pages at narrow and wide widths, in both themes, with
keyboard-only operation and reduced motion. Include empty, loading, error,
invalid and pending states. Check long labels, scrolling, dialog focus and nested
popovers. Confirm actual contrast after compositing colors. Record what was
visually verified; a successful build alone does not establish visual equivalence.
