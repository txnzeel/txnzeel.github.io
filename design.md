# Design: Tanzeel Aftab portfolio

The locked system. Every page shares it. Change it on purpose; the file is the rule.

## System
- Genre: atmospheric
- Shape of the first page: Marquee Hero
- Theme: Midnight
- Axes: dark/grotesk-sans/cool, posture: committed
- Signature: scattered dots that settle into a surface of bell curves, taken from the logo (`src/HeroField.jsx`). The dots answer the pointer, and carry on into the project scenes

## Tokens
`src/tokens.css` is the source of truth for colour, type, spacing, easing and duration. `src/base.css` holds the resets.
- Three near-black blue grounds (`paper`, `paper-2`, `paper-3`), two inks, one muted, amber accent
- A five-step scale (`scale-1` blue, aqua, lime, amber, `scale-5` coral) that colours the hero by height
- Each project owns one colour (`tone-<slug>`): its charts, graphics, screenshot frame and link band use it, with dark ink on top
- Colour floods: each project scene and case-study opening fills with its own tone; the footer is cream with solid bells
- Mona Sans throughout: weight 500 at 112.5% width for headings, 400 and 500 for text
- Type stays modest: only the hero passes 50px, section headings stop at 34px, body is 16px. Size is not a way to fill a screen
- The page is 1264px wide at most, with 80px between sections. No half of a screen sits empty: pair a heading with its content, or stack them closely
- Square corners, hairline rules, no shadows, no blur

## Controls
- Primary: accent fill, square, 52px. One per page.
- Secondary: 1px outline, same height
- The logo keeps its own sage colour

## Motion
- Calm. The hero forms in 2.8 seconds, then drifts at about 30 frames a second, and has a pause button. Keep its work per dot, never per pixel.
- One reveal (`data-reveal`), one scroll pattern (the dot scenes), one page change (the project title carries across)
- Under reduced motion the hero is a still frame and everything else is already in place

## Dot scenes
- `src/dotScenes.js` places the dots, `src/DotScenes.jsx` draws them on one pinned WebGL canvas, Scrolling picks the next shape; a spring with no bounce carries the dots there in its own time. Never tie the dots straight to the scroll position: wheel steps make it judder.
- Every dot stands for something real, and each scene says what. Counts come from the published outputs, never from a drawing that looks right.
- Reduced motion, no WebGL or a window shorter than 624px: each project shows its chart beside its text instead.
- The skills grid marks a dot only where a project's own case study shows the skill.

## Exports
`src/tokens.css` in this project.

## Project graphics
- `src/graphics.jsx` draws every project graphic from `src/graphics-data.json`. Rebuild that file with `node tools/graphics-data.mjs`, which reads the published outputs in each repository and stops if a checked figure no longer matches.
- One finding per graphic, stated in the title. The finding is solid dark ink, context is the soft shade. No screenshots of charts.
- Real screenshots appear only for TR-InsightForge, framed on its colour.
