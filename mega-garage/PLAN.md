# MEGA GARAGE — Design · Drive · Fly

A clean, realistic web app where you **design cars and planes**, then **drive and fly** them in a big world with cities and airports. Built with plain HTML5 + JavaScript + CSS, no build step, no libraries.

Open `index.html` (or the live GitHub Pages link) and pick a tab:

| Tab | What it does |
| --- | --- |
| 🔧 GARAGE | Design your car or plane, choose parts and energy |
| 🌆 WORLD | Drive on the road or fly above the cities/airports |
| 📋 PLAN | This plan, plus simple help and controls |

## Style

The learner asked for **clean**, **no rainbow**, and **real colors**.

- Light background (`#f2f6f7`), white cards, dark slate text.
- Exactly **one accent: teal `#0f8f8f`** for buttons, active states, bars and labels.
- No rainbow gradients, no glowing shadows, no confetti, no neon.
- "Real colors" live on the canvas: real car-paint colors (red, navy, silver, black, green…), blue sky, white clouds, green grass, grey asphalt, concrete/beige/brick buildings, red/green wingtip lights.

## Phase 1 — The Garage (done)

- Two vehicle tabs: **CAR** and **PLANE**, each with a live canvas preview that redraws when a part changes.
- **1000 parts for the car** and **1000 parts for the plane** = 2000 parts, generated procedurally in `buildParts()` so each has a unique name, material, style, color, rarity and stat boosts.
- 10 slots per vehicle plus **Engine** and **Outer Rims** (12 for the car, 11 for the plane), generated procedurally into 1000 parts per vehicle. Catalog with slot filter, text search and pagination (48 per page). Click a part = equip it into its slot. The studio has a **Tinkercad-style workplane grid, X/Y/Z axis gizmo, MODEL PARTS outliner with click-to-select** (teal selection box + transform arrows), and **GRID / FIT / HOME** camera buttons.
- Four stats: SPEED, POWER, STYLE, RANGE, computed from equipped parts + energy.
- **Smooth 3D models**: rounded 20-point body profiles, 18-segment fuselages, 22-segment wheels and per-face gradient lighting. Five different **outer rim** designs and a visible **engine** block (V cylinders on the car, turbine rings on the plane).

## Phase 2 — Energy (done)

6 fuels (Petrol, Diesel, Biofuel, Jet A-1, Rocket Fuel, Hydrogen Cell) and
7 batteries (Li-Ion, Graphene, Solid-State, Sodium, Solar, Supercapacitor, **Nuclear**).
The **☢️ Nuclear Battery** is available for **both** car and plane, gives endless range (100), top speed (120) and a teal engine tint. Selecting an energy changes top speed, range, engine color and the HUD badge.

## Phase 3 — DRIVE / FLY buttons (done)

- Big **🚗 DRIVE** and **✈️ FLY** buttons on the garage open the world in that mode.
- Same two buttons inside the world switch mode any time. **SPACE** toggles too.
- Arrow keys / WASD or on-screen phone buttons: ◀ ▶ steer, ▲ gas, ▼ brake. **⚡ NITRO** (hold, or Shift) adds a boost.
- Fly mode raises ALT altitude, adds clouds, plane shadow and contrails; a car that flies switches to the plane view.

## Phase 4 — The World (done)

- Infinite looping road in a clean pseudo-3D perspective projection (`proj()`).
- **8 named cities** (extra tall towers + name popup) and **7 named airports** (runway, control tower, hangar, blinking beacon, name popup).
- Realistic details: sun/moon, clouds, distant skyline, grass grid, white lane dashes, window grids, billboards, trees, street lamps, traffic cars, birds, speed lines and weather rain.
- Day ☀️ / Night 🌙 toggle, mini-map with city/airport markers, money earned per km (saved in `localStorage`).

## Phase 5 — Later ideas (next)

- Save/load named designs.
- Spend earned money to unlock rare parts.
- More worlds (desert, snow, islands) and a true Three.js 3D camera.

## Debug notes (fixed)

- **Typing in the search box broke the game.** A space launched the world, `W` pressed the gas and arrow keys steered. Root cause: the global `keydown` handler never checked the event target, so it stole keys from form fields. Fixed by ignoring `INPUT`, `TEXTAREA` and `SELECT` targets in `keydown` (while `keyup` still clears keys so nothing gets stuck).
- **No search matches showed a blank box.** Fixed with a friendly "No parts found — Try another word, or choose ALL SLOTS." empty state.
- **Verified** with a 101-check automated browser play loop (every slot, every energy type, both vehicles, keyboard, touch buttons, drive/fly, night/rain, plan tab, invariants): 0 failed, 0 runtime errors, 0 console errors. Also checked a 390 px phone width (no horizontal overflow) and confirmed money persists in `localStorage`.

## Teacher note

A real GTA 6 is made by hundreds of people with a huge 3D engine; one HTML page cannot copy that. This project instead shows what a browser can really do: a clean, realistic, animated world drawn 60 times a second from math, plus 2000 generated parts and 13 energy types — all in one self-contained file.

## Verification

`window.__appDebug` exposes `partCounts()`, `energyIds()`, `nuclearForBoth()`, `snapshot()`, `setVehicle()`, `setEnergy()`, `goWorld()`, `key()`, `step()` and `renderPartCount()` so every count and interaction can be asserted in a real browser.
