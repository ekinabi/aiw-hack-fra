# Brand evidence and provenance

Reviewed 2026-10-30.

## Verified Condor references

- [Condor Europe homepage](https://www.condor.com/eu/): primary reference for current customer navigation, booking/service entry points and destination content.
- [Condor: Our new look](https://www.condor.com/eu/fly-with-us/condor-partner/our-new-look.jsp): describes stripes as a recognizable identity motif, retains the compass/logo and yellow, and names Sunshine (yellow), Passion (red), Sea (blue), Island (green), and Beach (beige).

These observations establish the brand direction. They do not establish official hexadecimal values, font files, logo spacing rules, or a component specification. The page text was inspected; this package does not claim a pixel-perfect reproduction of the current website.

## Repository design decisions

The CSS palette, system-font stack, spacing, radii, sizing and component guidance in this skill are deliberate prototype conventions. Yellow with dark text is the default action treatment; blue is reserved for links/focus and selected informational accents. Color-family names from the brand page do not imply that approximate UI colors are official fleet colors.

Use the local files for routine work; no network access is required to apply this skill. If the user supplies an approved brand kit or requests exact current-site parity, inspect that evidence and update the shared tokens and this provenance note. Do not present estimates as verified brand specifications.

## Assets

No official logos, photographs or proprietary font files are bundled. Use supplied or already approved repository assets with their provenance intact. Do not hotlink production-site imagery as a shortcut. An ordinary text brand label and neutral image placeholder are acceptable until suitable assets exist.

## Repository skill discovery

This skill lives in .agents/skills/condor-ui-design so developers receive the same version through Git. [Official Codex skill documentation](https://developers.openai.com/codex/skills/) documents repository discovery in .agents/skills, including the repository root.
