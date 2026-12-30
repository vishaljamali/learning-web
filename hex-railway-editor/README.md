# Hex Railway Editor

A pointy-top hexagonal railway layout editor built with Vite, React, Tailwind CSS, and native SVG.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The production build is in `dist/`.

## Add your own track

1. Add a `.svg` file to `public/tracks/`.
2. Use `viewBox="0 0 173.205 200"` for a pointy-top hexagon with radius `100`.
3. Register it in `src/config/trackPalette.js` with an `id`, `name`, `svgPath`, and `category`.
4. Run `npm run dev` and the new piece appears in the palette.

The left vertical edge midpoint is `(0, 100)`, the right vertical edge midpoint is `(173.205, 100)`, the top-right edge midpoint is `(129.904, 25)`, and the top-left edge midpoint is `(43.301, 25)`.

## Test and build

```bash
npm test
npm run build
```
