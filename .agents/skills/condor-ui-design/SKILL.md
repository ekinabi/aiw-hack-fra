---
name: condor-ui-design
description: Design, implement, or review consistent Condor-branded web frontends in this repository, including customer journeys and internal employee tools. Use for UI layout, styling, components, responsive behavior, and visual polish; not for backend-only work or unrelated brands.
---

# Condor UI design

Create calm, usable interfaces with a recognizable Condor identity. Follow the repository AGENTS.md workflow; this skill adds design guidance, not another Git or deployment process.

## Start with the existing product

Inspect the target app, shared components, styles, and relevant specs before changing UI. Determine whether the task belongs in apps/customer or apps/internal. Preserve the chosen framework and existing component library. Reuse established primitives; do not introduce a second design system for one screen.

Read [design guidance](references/design-guidance.md) for the applicable audience and components. Read [brand evidence](references/brand-evidence.md) when selecting brand assets or changing brand choices. The supplied [CSS tokens](assets/condor-tokens.css) are a framework-neutral prototype baseline, not an official Condor brand specification.

## Make the design consistent

- Use a light neutral canvas, white surfaces, dark ink, and restrained sunshine-yellow emphasis. Use the stripe motif in one small brand area, away from text and interactive controls.
- Establish a clear page title, task-oriented grouping, and one dominant action per task region. Avoid turning every section into a card.
- Use the shared typography, spacing, control heights, radii, and semantic colors in the token asset. Prefer semantic tokens over new literal values.
- If the app already has a theme, map these roles into it rather than importing conflicting global styles. When starting fresh, copy the tokens once into the application's existing styles location. Once multiple apps need them, use one shared source suitable for the chosen stack.
- Keep token changes centralized and intentional across both audiences. Record adopted app token/component locations in specs/ui-design.md when implementation first establishes them; use that as the working source of truth thereafter.
- Use existing authorized logo assets unchanged. If absent, render a plain-text Condor label; do not redraw the compass, invent a logo, or fetch proprietary fonts from unrelated sites.
- Keep the interface within the requested feature scope. Do not invent booking functionality, prices, operational data, or deployment steps for visual completeness.

## Check the actual result

For an implemented UI, inspect a narrow mobile viewport (about 375 px) and a desktop viewport (about 1440 px), plus keyboard focus and the changed interaction. Check overflow, labels, disabled/error/loading/empty states that apply to the feature, and text/control contrast. Do not claim visual verification without rendering it; state limitations if the environment cannot render.

Keep validation proportional to the repository's rapid-prototype workflow. Reuse existing checks; do not build an extensive test suite just for styling. Report changed surfaces and any unresolved asset or visual-verification limitations.
