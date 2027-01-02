# Learning Web 🚀

Fun HTML5 + JavaScript + CSS projects. Open `index.html` (or visit the GitHub Pages site) to explore everything — no install needed!

## Projects

| File | What it is |
| --- | --- |
| `index.html` | **Games & Movies Hub** — colorful landing page with animated cards linking to every project. |
| `lab-notebook/index.html` | **Lab Notebook** — calm, clean experiment notes with chemical formulas (with subscript preview), ingredients/materials with amounts and units, steps, results, search, edit/delete, print, safe example, and `localStorage` saving. |
| `mega-garage/index.html` | **MEGA GARAGE — Design, Drive & Fly** — clean light UI with one teal accent, no rainbow gradients and real colors. Design a **car** or **plane** in a **smooth 3D Tinkercad-style studio** with 1000 parts each (12 car slots / 11 plane slots, including **Engine** and **Outer Rims**), plus 6 fuels + 7 batteries including the ☢️ **NUCLEAR BATTERY** for both vehicles. Big **🚗 DRIVE** and **✈️ FLY** buttons open a clean pseudo-3D world: blue sky, green grass, grey road, real building/paint colors, **8 named cities** and **7 airports** with runways, towers, hangars and beacons. Phone touch buttons, NITRO, day/night, rain, mini-map, money per km (`localStorage`), `window.__appDebug`. See `mega-garage/PLAN.md`. |
| `skyline-racer-3d.html` | **Skyline Racer 3D** — a realistic 3D car & jet game built with Three.js. Choose from **50 cars and planes**, earn money, unlock faster vehicles, hold the **⚡ NITRO** button, and transform from car to jet with **SPACE**. Real physics: thrust, drag, gravity, lift, tire grip, banked turns. **Ultra graphics:** bloom glow, neon city wall behind the buildings, neon highway strips, glowing arches &amp; billboards, hot air balloons, flying drones, **5 glowing ghost riders on motorcycles** (pass them for +$100), tire smoke, jet contrails, nitro speed streaks, **rain / snow weather with lightning**, wet-road neon reflections, aurora borealis, rooftop searchlights, holographic sky ads, neon wheel rims, lane arrows, rooftop antennas &amp; shop awnings, license plate, birds and a satellite, plus a starry night mode. **Detailed jet mode:** swept delta wings, twin canted fins, bubble canopy, wingtip strobes, intake turbines, afterburner shock diamonds, nose probe, and glowing SKY-3D wing decals. |
| `skyline-racer-multiplayer/index.html` | **Skyline Racer 3D — 5 Player Multiplayer** — race up to **5 players** in one live 3D city room! Pick name, color & vehicle, share a room code, see friends' cars and jets with floating name tags, grab shared sky rings, live 5-racer leaderboard, countdown & finish podium. Uses a tiny WebSocket relay in `server.js` for online rooms across devices, and automatically falls back to BroadcastChannel so different tabs work on GitHub Pages. |
| `movie-page.html` | **Rocket's Rainbow Adventure** — a colorful 36-second animated movie drawn on `<canvas>` with a player, chapters, captions, and a "Be the Director" panel. |
| `buddy-come-home.html` | **Buddy, Come Home** — a cinematic realistic short about a lost dog and a boy, with rain, wet reflections, fur strokes, film grain, and two endings. |
| `dinosaur-3d-movie/index.html` | **Dinosaur World 3D** — a full **30-minute (30:00) 3D movie** in Three.js with 8 chapters, 25 animated dinosaurs & flying reptiles (Brachiosaurus, Triceratops, Stegosaurus, Ankylosaurus, T-Rex, Velociraptors, Pteranodons, river reptile), realistic procedural scale/bump/roughness skin textures, eyelids, tongue and breathing animation, detailed ferns/grass/reeds/mossy rocks/logs, colorful flowers, mushrooms, river pebbles, lily pads, nests, dragonflies, butterflies, layered palm &amp; canopy trees, flowing river with Fresnel reflections and sun glints, volumetric sunbeams, soft clouds, lens flare &amp; film grading, fireflies, volcano eruption with lava & ash, meteor shower & impact, procedural roars/chimes/booms, captions, 1×–16× speed, chapter jumps, 4 camera modes, 1×–16× speed, 4 camera modes, and a Director panel for hero colors, weather, Realism FX and Life Details toggles. Includes 87 extra dinosaur anatomy details plus species-specific calls, footsteps and river splashes. |
| `student-rental/index.html` | **CampusRent** — a calm, clean student rental app with **student accounts** (log in or sign up; demo password `1234`). Search and filter **24 borrowable items**, save favorites, choose rental days, track active rentals, return one item or **Return all**, claim daily coins, and list your own items. Saves state with `localStorage`. |
| `owner-desk/index.html` | **My Renters** — owner desk showing every account that has logged in (with last login time and ONLINE badge) and who rented each item. Filter active/returned, add a rental by hand, or use **Return item** / **Return all rentals**. Shares data with CampusRent. |
| `train-control/index.html` | **Track Layout Editor** — official StellwerkSim catalog and 29 symbols, with modular horizontal/vertical/curved track pieces, endpoint auto-connect, attached signals that move with track, double-rail/sleeper drawing, area tools, undo/redo, ENR/scale fields, templates, Fahrstraßen routes, route preview marker, projects and zoom/pan. Preview only; no full interlocking simulation. |
| `spdr60-editor/index.html` | **SpDrS60 Grid Interlocking Editor** — strict 2D grid schematic railway panel (60×30 default, 24px cells). Paint straight tracks, diagonals, four switch orientations, left/right signals, platforms and entry/exit portals; edit tile labels and timing scale, export/import JSON; Simulate Mode locks routes green, marks occupied track red, sets switches and green signals, and runs a train through the grid. |
| `hex-railway-editor/dist/index.html` | **Hex Railway Editor** — Vite + React + Tailwind pointy-top hexagonal railway editor. Four starter SVG tiles, place/rotate/erase/pan/toggle-switch tools, closed/open route indicators, cursor-centered zoom, undo/redo, grid and coordinate toggles, JSON import/export, and self-contained SVG plus 2× PNG export. Source is in `hex-railway-editor/`; custom tiles go in `hex-railway-editor/public/tracks/` with `viewBox="0 0 173.205 200"`. |

| `train-control/reference/index.html` | **StellwerkSim Layout Element Reference** — searchable list of all 29 official elements with parameters, rules, and symbol images. |

| `nasa-space-launch/index.html` | **NASA Space Launch 3D** — build a satellite in a 3D Hangar with **53 installable parts** and an Install All 53 button, launch a rocket, collect 5 parts, dodge asteroids and deploy your satellite. Includes color-rich Earth, Mars, Jupiter and ringed Saturn, keyboard and phone controls. |

| `chess-ai/index.html` | **Chess vs AI** — a calm, clean 2D chess game. Play White against Easy, Medium, or Hard AI, with legal-move hints, undo, board flip, castling, en passant, pawn promotion, checkmate, and stalemate. |

| `yahtzee-multiplayer/index.html` | **Yahtzee with Friends** — calm, teal multiplayer dice game for up to **5 players**. Room codes, dice holding, up to 3 rolls, all 13 score boxes, upper-section bonus, extra-Yahtzee bonuses and joker rules. Uses a WebSocket room relay on the local server and BroadcastChannel for multiple tabs on GitHub Pages. |
| `dino-animation/index.html` | **Dino Dance!** — a colorful 20-second looping canvas movie with a dancing green dinosaur, moving clouds, flowers, music notes, captions, play/pause, restart, speed control, and a scrubable timeline. |

| `super-ai/index.html` | **SuperAI** — a Gemini-style knowledge chat with 140+ built-in topics, including world knowledge, Google, Gemini, ChatGPT, history, news and football knowledge and local helpers for simple explanations, stories, poems, emails, jokes, safe arithmetic (including percentages), study plans, and blueprints for robots, houses, gardens, bedrooms, parties, science projects, trips, businesses, or any idea. **Privacy:** local knowledge first; unknown questions use automatic Google suggestions with autocorrect. No chat history storage; only the corrected query is sent to Google. Safety mode removes private information from the display, blocks harmful requests, and provides supportive self-harm guidance. “Forget chat” clears the conversation. Includes automatic yearly knowledge refresh, a private local canvas image maker, architect plans for cars, houses and showers, print/save document, phone-friendly layout, and a YouTube channel watchlist for links only (no downloads or recording). |
| `iq-chat/index.html` | **IQ Chat** — a Gemini-style adaptive brain-test chat with **40 questions** across patterns, logic, math, letters, odd-one-out and history categories, plus **27 general knowledge topics** including history. Start a 10-question test or quick 5, type answers in natural chat, receive correct/incorrect explanations, adapt difficulty after every answer, track progress and score, and restart. Includes a fun score with a clear disclaimer that it is not a real IQ measurement. Fully local: no network requests, chat storage or external AI service. |

## Run ALL pages with server.js 🖥️
One Node.js server serves **every HTML page** in this repo, plus the shared login/rental API:

```bash
node server.js
```

Then open **http://localhost:8787** — every link on the hub works! Direct page URLs:

| Page | URL on server.js |
| --- | --- |
| Games & Movies Hub | `http://localhost:8787/` |
| Skyline Racer 3D | `http://localhost:8787/skyline-racer-3d.html` |
| Skyline Racer 3D — 5 Player | `http://localhost:8787/skyline-racer-multiplayer/index.html` |
| Yahtzee with Friends | `http://localhost:8787/yahtzee-multiplayer/index.html` |
| Rocket's Rainbow Adventure | `http://localhost:8787/movie-page.html` |
| Buddy, Come Home | `http://localhost:8787/buddy-come-home.html` |
| Dinosaur World 3D | `http://localhost:8787/dinosaur-3d-movie/index.html` |
| CampusRent | `http://localhost:8787/student-rental/index.html` |
| My Renters | `http://localhost:8787/owner-desk/index.html` |
| Track Layout Editor | `http://localhost:8787/train-control/index.html` |
| StellwerkSim Element Reference | `http://localhost:8787/train-control/reference/` |
| NASA Space Launch 3D | `http://localhost:8787/nasa-space-launch/index.html` |
| Dino Dance! | `http://localhost:8787/dino-animation/index.html` |
| Hex Railway Editor | `http://localhost:8787/hex-railway-editor/dist/index.html` |
| SuperAI | `http://localhost:8787/super-ai/index.html` |
| IQ Chat | `http://localhost:8787/iq-chat/index.html` |

Folder links like `/student-rental` also work (they open `index.html`). Any new `.html` file you add is served automatically — no server edit needed! Check `GET /api/pages` to see the live list. Accounts are saved in `server/data.json` (ignored by git). Both apps show a green **🟢 Server (all accounts)** badge when connected, and fall back to browser `localStorage` on GitHub Pages.

### Deploy on SnapDeploy
`server.js` reads `process.env.PORT` and binds `0&#46;0&#46;0&#46;0`, and `Dockerfile` copies **all** HTML pages and folders with `COPY . .`, sets `ENV PORT=8080` / `EXPOSE 8080` with `CMD ["npm", "start"]`. So SnapDeploy can inject any `PORT` (default `8080`) and the app will listen on it. Health check: `GET /health` → `ok`, or `GET /api/health` → JSON with the active port.

## Controls in Skyline Racer 3D
- `W` / `↑` accelerate &nbsp;·&nbsp; `S` / `↓` brake / descend
- `A` `D` steer / bank &nbsp;·&nbsp; `SPACE` car ⇄ jet
- `SHIFT` or the on-screen **⚡ NITRO** button for nitro
- `R` restart
