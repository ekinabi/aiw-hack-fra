# UI decisions

These are repository conventions for a Condor-inspired prototype, not official brand requirements.

## Customer and employee surfaces

| Area | Customer: apps/customer | Internal: apps/internal |
| --- | --- | --- |
| Priority | Understand the offer and complete the next step | Find, compare and act on operational information |
| Layout | Generous section spacing; clear journey and summary | Compact sections; persistent navigation where useful |
| Imagery | Relevant destination imagery if available | Avoid decorative destination heroes |
| Data | Plain-language itinerary, fare and service summaries | Aligned tables, filters and explicit status/action columns |
| Branding | Small stripe accent plus restrained yellow actions | Same tokens, quieter branding and less decoration |

Both areas share controls, focus treatment, type scale and semantic status meanings. Do not make the employee UI a separately styled product.

## Typography and layout

Use the supplied system sans-serif fallback until approved font assets exist. Body text is 16 px with roughly 1.5 line height; dense table text may be 14 px. Use sentence case, 600-700 weight for headings and tabular numerals for comparable figures. Keep paragraphs to about 65 characters per line.

Use the 4/8 px spacing scale. Customer sections typically have 32-48 px vertical separation; operational groups 16-24 px. Limit customer content to 1200 px; internal tables can use the available width. On narrow screens stack forms and summaries, keep labels visible, and contain horizontal scrolling within genuinely wide tables.

## Component contract

- Buttons: filled yellow with dark text for the primary action; white with an ink border for secondary; underlined text for tertiary navigation. Keep labels specific. Use a 44 px minimum touch target; avoid yellow text on white. Disabled controls need semantic disabled state, not only a faded appearance.
- Inputs: persistent visible label, 48 px minimum default height, neutral border, clear focus ring. Use the stronger control-border token for inputs; the subtle border is for dividers only. Put units and hints near the input. Associate errors with their field and preserve entered values.
- Cards and panels: white on a soft neutral canvas, modest radius, thin divider or restrained shadow. Use sections and spacing when a card adds no meaningful grouping. Avoid glass effects, floating decorative blobs and gradient-heavy backgrounds.
- Navigation: mark the active item with more than color. Keep customer task steps understandable; use a quiet sidebar or header for internal navigation according to existing patterns.
- Tables: semantic headers, aligned numeric values, predictable row actions, readable empty/loading states. On mobile keep key information accessible; do not silently hide action or status columns.
- Status: use explicit text and optionally an icon in addition to semantic color. Decorative stripe colors are not status definitions. Reserve red for errors/destructive actions within operational UI.
- Stripes: use the supplied equal-width vertical yellow/white pattern only as a small decorative strip or accent. Keep it aria-hidden when rendered as its own element. Never place essential text over the pattern.
- Motion: use short functional transitions only and respect reduced-motion preferences.

## Content and accessibility

Use the requested language consistently. Display currency, date format and timezone when ambiguity matters. Label demo data as such, and do not imply a working reservation or payment flow where none exists.

Aim for text contrast of at least 4.5:1 (3:1 for large text) and 3:1 for meaningful control boundaries. Validate actual adjacent colors, especially when adding imagery or muted text. Provide visible keyboard focus, programmatic labels and semantic controls. A double light/dark focus ring from the tokens supports both light and dark surroundings.

## Narrow completion review

Review the changed page at mobile and desktop widths, the primary action, keyboard traversal, and relevant empty/error/loading states. Verify that the result uses existing shared components and that any intentional token deviation is recorded. Prefer a short visual check and existing relevant build/type checks over new test infrastructure.
