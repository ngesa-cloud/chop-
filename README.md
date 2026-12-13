# Chop UI

**Live app:** https://ngesa-cloud.github.io/chop-/

Client-side web app that slices an image into numbered PNG tiles for Instagram profile grids (`3:4`) or carousels (`1:1`). All cropping, padding, and ZIP packaging runs locally in the browser using HTML5 Canvas and JSZip.

## Features

- **Profile grid (`3:4`)**: Exports `1080 × 1440` (or `720 × 960`) portrait tiles with reverse posting order (`09` first, `01` last) so the completed grid aligns on an Instagram profile.
- **Carousel (`1:1`)**: Exports `1080 × 1080` (or `720 × 720`) square tiles ordered `01` through `09`.
- **Smart padding & center crop**: Samples the image's top-left pixel `(0, 0)` to pad wide images seamlessly, with an optional custom padding color picker or Center crop mode.
- **Grid presets**: `3 × 3` (9 pieces), `3 × 2` (6 pieces), `3 × 1` (3 pieces), and `2 × 2` (4 pieces).
- **Inspect & export**: Source fit cut-line overlay, tile lightbox with keyboard navigation, individual PNG downloads, and one-click ZIP export (`<sanitized-stem>_<unix-time>_<mode>.zip`).

## Scripts

```bash
npm run dev      # Start Vite dev server on port 3000
npm test         # Run unit tests for layout and ordering logic
npm run lint     # Type-check with tsc --noEmit
npm run build    # Build production bundle into dist/
npm run preview  # Preview the production build locally
npm run clean    # Remove dist/
```
