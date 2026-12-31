# Hex Railway Editor

A pointy-top hexagonal railway layout editor built with Vite, React, Tailwind CSS, and native SVG.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The production build is in `dist/`.

## Mirroring and occupancy

- Every tile includes `flipX`, `flipY`, and `trackState`; older JSON defaults them to `false`, `false`, and `free`.
- JSON export contains only permanent layout properties: `q`, `r`, `tileId`, `rotation`, `flipX`, and `flipY`. Import resets runtime values to `free` and `closed` for switches.
- **H** and **V** flip the active brush and its ghost preview. In **Mirror** mode, select a placed tile and use the same buttons to flip it; all changes support undo/redo.
- **Track State** or **S** cycles a placed tile through **free → reserved → occupied → free**.
- Reserved track paths turn amber; occupied track paths turn red. No text badges are used.

## Switch states

- New switch tiles default to `state: "closed"`; non-switch tiles omit `state`.
- Choose **Toggle Switch** or press **T**, then click a placed switch. **Alt+click** in Place mode also flips it.
- **CLOSED** highlights the main route and dims the branch. **OPEN** highlights the diverging branch and dims the main route.
- Hover a switch to see its `(q, r)` coordinates, rotation, and current state.
- State changes support undo/redo but are not included in JSON export. Older JSON files without a switch state import as `closed`.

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
