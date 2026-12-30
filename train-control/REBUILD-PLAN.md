# Browser StellwerkSim Rebuild Plan

## Goal

Build a browser railway signal-box simulation with the same working principle as StellwerkSim:

- a real track layout and track graph;
- operator-controlled points and signals;
- safe route setting and route locking;
- track-circuit occupancy;
- timetable-driven train movements;
- correct arrival, departure and section release;
- no random or decorative railway components.

The PDF is only a visual reference. It is not the final simulation engine.

## Guiding rules

1. Every railway element must come from a scenario definition.
2. Every train must follow graph edges and allowed travel direction.
3. Safety logic comes before visual effects.
4. Do not hard-code separate train paths for each route.
5. Trains must come from a timetable, not random spawning.
6. The same scenario and operator actions must produce repeatable behavior.
7. The StellwerkSim manual is the reference for operating rules.

## Development and design approach

This is a **modular, data-driven, event-driven and graph-based** design. It is **not hard-coded**.

- **Modular:** scenario, graph, interlocking, train movement, clock, renderer, controls, persistence and tests are separate modules.
- Data-driven design: railway elements and timetable entries come from scenario JSON.
- **Event-driven:** button presses and timetable events call the interlocking engine; the engine updates state and notifies the renderer.
- **Layered:** model → interlocking/movement → renderer/UI. The renderer does not decide safety.
- **Deterministic:** a scenario seed and timestamp-based clock make repeatable runs possible.

The current simplified app is not the target design. Its hard-coded routes must be replaced by this model.

## Components

| Component | Responsibility |
| --- | --- |
| Scenario data | Defines station, tracks, points, signals, platforms and labels |
| Track graph | Connects sections and defines allowed travel direction |
| Track circuits | Show whether each section is free or occupied |
| Points and switches | Select the route through a junction |
| Signals | Show scenario-defined aspects and control train permission; types are defined in the SRS |
| Interlocking engine | Finds routes and enforces safety rules |
| Route controller | Handles route requests, locking, cancellation and release |
| Timetable | Defines train numbers, types, times and destinations |
| Train movement | Moves trains along graph edges and updates occupancy |
| Simulation clock | Controls time, pause, speed and scheduled actions |
| Browser renderer | Draws tracks, signals, points and trains |
| Browser controls | Connects buttons to the interlocking engine |
| Layout editor | GUI drag-and-drop editor for creating and modifying scenarios before playback |
| Scenario persistence | Saves and loads layout and timetable data |
| Tests | Checks safety rules, movement and browser behavior |

## Data schema and geometry

Every component must have these common fields:

- `id`: unique string identifier
- `type`: component type
- `name`: display name
- `geometry`: numeric position or polyline
- `state`: current runtime values

### Required fields

| Component | Required fields and states |
| --- | --- |
| Track section | `id`, `geometry`, `length`, `circuitId`, `occupied`, `lockedBy`, `edges` |
| Point | `id`, `geometry`, `position` (`N` or `R`), `common`, `normal`, `reverse`, `lockedBy`, `detected` |
| Signal | `id`, `type`, `geometry`, `aspect`, `routeId`, `approachLock`, `operatingMode` |
| Route | `id`, `startSignal`, `exitSignal`, `sections`, `points`, `state` |
| Train | `id`, `currentEdge`, `direction`, `progress`, `routeId`, `state` |
| Timetable entry | `trainId`, `type`, `entryTime`, `destination`, `platform` |

| Editor session | `id`, `type`, `canvas`, `components`, `selectedComponentId`, `mode`, `dirty` |

### Numeric geometry

The reference track image is **1288 × 465 logical pixels**. Use x to the right and y downward. Curves are polylines; points and signals use x/y coordinates. Length is calculated from the polyline. Full scenario data must contain numeric geometry for every component. The example below shows the required format, not a replacement for the complete layout dataset.

```json
{
  "canvas": {"width": 1288, "height": 465, "units": "logical pixels"},
  "components": [
    {"id": "T001", "type": "trackSection", "geometry": {"points": [[20, 70], [180, 70]]}, "occupied": false, "lockedBy": null},
    {"id": "P001", "type": "point", "geometry": {"x": 150, "y": 70}, "position": "N", "lockedBy": null},
    {"id": "S001", "type": "signal", "geometry": {"x": 20, "y": 57}, "aspect": "RED", "routeId": null}
  ]
}
```

## Editor-based layout creation

The system shall provide a GUI drag-and-drop editor before simulation playback. Layouts are created by the user from components in the editor; no predefined station dataset is required.

1. Open the editor and select a component from the palette.
2. Drag the component onto the canvas and place it at numeric coordinates.
3. Connect track sections and assign point, signal and level-crossing elements.
4. Validate the graph and save the scenario.
5. Start the simulation and play the timetable.
6. Return to the editor to modify and replay the layout.

The editor must create the same component IDs, types, geometry and states used by the simulation engine.

The component catalog shall use the official StellwerkSim Gleisbildelemente list. Component types, ENR rules, SW-Wert, direction and naming attributes must come from that manual. Do not invent components, lengths, default states or parameters; unresolved attributes must be marked unresolved. It must not replace interlocking rules with random components.

## Working sequence

1. The timetable schedules a train at an entry signal.
2. The operator presses the start-signal button and then the exit-signal button.
3. The interlocking engine finds a route through the graph.
4. It checks point positions, occupied sections and conflicting locks.
5. If the route is safe, it locks the sections, sets the points and clears the signal.
6. The train moves along the route and updates track occupancy.
7. The route display shows the active route.
8. Sections are released after the train clears them.
9. The signal returns to the correct aspect and the timetable continues.

## Implementation phases

### Phase 1 — Scenario and graph model

- Define the reference station as structured data.
- Create track-section, point, signal, platform and endpoint records.
- Add graph and direction unit tests.
- Validate every graph edge.

### Phase 2 — Interlocking engine

- Find routes with direction and point constraints.
- Check occupied sections and conflicting locks.
- Implement signal aspects and route release.
- Test valid routes, occupied routes, conflicting routes and invalid point positions.

### Phase 3 — Train movement and timetable

- Load trains from a timetable.
- Move trains along graph edges with correct direction.
- Update track circuits as trains enter and leave sections.
- Release sections only after the train clears them.
- Test platform arrival, siding arrival and through movements.

### Phase 4A — GUI drag-and-drop layout editor

- Implement palette, drag-and-drop placement, selection, movement and deletion.
- Assign IDs, types and numeric geometry to new components.
- Validate and save scenarios before simulation playback.
- Test editor workflows and keyboard alternatives.

### Phase 4 — Browser renderer, editor integration and simulation playback

- Render graph geometry on canvas or SVG.
- Place accessible controls over signals, points and route buttons.
- Connect controls to the interlocking engine.
- Add timetable, occupancy, station log and help panels.
- Keep wide-screen, phone and Big Screen layouts usable.

### Phase 5 — Advanced operating rules

- Add approach locking and sectional release.
- Add emergency cancellation and emergency point operation with counters.
- Add SM key behavior and buzzer acknowledgement.
- Add level crossings, block sections and neighboring-station controls only when the scenario defines them.

### Phase 6 — Verification and deployment

- Run all unit tests.
- Run a real-browser control matrix and a long automated test.
- Check wide-screen and phone screenshots.
- Check console errors, state invariants and route release.
- Commit and push only intended files.

## Definition of done

- No random or undefined railway components.
- Every train follows a valid graph route and allowed direction.
- Occupied or conflicting routes are rejected.
- Points cannot move through occupied or locked routes.
- Signals and route displays match the interlocking state.
- Track circuits and route locks are released correctly.
- Scenario and seed produce repeatable behavior.
- All browser controls work without JavaScript errors.
- Wide-screen, phone and Big Screen layouts are verified.

- The GUI editor can create, modify, validate, save and reload a layout before simulation playback.

## First milestone

Implement Phases 1 and 2 for the reference station before adding visual effects. The first usable milestone is a safe, tested track graph with route setting and locking, not a decorative copy of the PDF.

## References

- Control manual: https://doku.stellwerksim.de/doku.php?id=stellwerksim:spieler:stellwerk_steuern
- Track-layout manual: https://doku.stellwerksim.de/doku.php?id=stellwerksim:spieler:gleisbild
- Route manual: https://doku.stellwerksim.de/stellwerksim:erbauer:anlagen:gleiseditor:fahrstrasse
- Signal manual: https://doku.stellwerksim.de/doku.php?id=stellwerksim:erbauer:anlagen:gleiseditor:elemente:signal
