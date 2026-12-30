# Verification Plan for SRS-STW-001

**Project:** Browser StellwerkSim  
**Document ID:** VP-STW-001  
**Version:** 1.0  
**SRS:** `train-control/SRS.md`  
**Source plan:** `train-control/REBUILD-PLAN.md`

## 1. Purpose

This plan verifies every SRS requirement. Each test case has a unique ID, references one SRS requirement and links to the source-plan section.

## 2. Test environment and data

- Browser: current desktop Chrome or Chromium.
- Unit tests: Node.js test runner for graph, interlocking and movement logic.
- Test widths: 1280 px and 390 px.
- TS-01: valid scenario with unique IDs and numeric geometry.
- TS-02: scenario with an occupied section and a conflicting route lock.
- TS-03: timetable with four trains and a fixed random seed.
- TS-04: invalid scenario and invalid operator action.
- TS-05: component catalog containing every defined component type and state.
- TS-07: official StellwerkSim element catalog and draggable components with verified attributes.

## 3. Entry and exit criteria

**Entry:** SRS and source plan are available, test data is prepared, and the browser error hook is installed.

**Exit:** all 38 verification cases pass, all SRS IDs are covered, and no critical or high-severity defect remains open.

## 4. Verification cases

| Test ID | SRS ID | Method | Procedure | Expected result | Plan trace |
| --- | --- | --- | --- | --- | --- |
| V-001 | SRS-F-001 | Unit and browser | Load TS-01, then load a scenario with a duplicate ID and missing geometry. | TS-01 loads. Invalid records are rejected with an error. | Scenario data; Phase 1 |
| V-002 | SRS-F-002 | Unit | Validate valid edges and an invalid direct normal-to-reverse edge. | Valid edges pass. Invalid edges are rejected. | Track graph; Phase 1 |
| V-003 | SRS-F-003 | Unit and browser | Inspect point fields, then attempt to move an occupied or locked point. | Required fields are present. The point movement is rejected. | Points and switches; Phases 2 and 5 |
| V-004 | SRS-F-004 | Unit and browser | Check initial signal type and scenario-defined aspect, then set and release a safe route. | Signals start in the defined initial aspect. Only the engine changes aspect or operating mode. | Signals; Phase 2 |
| V-005 | SRS-F-005 | Browser | Press a start-signal button and then an exit-signal button. | A route request is created with the correct two signal IDs. | Route controller; Working sequence step 2 |
| V-006 | SRS-F-006 | Unit | Request a valid route and routes with invalid direction or point constraints. | Valid route is found. Invalid routes are rejected. | Interlocking engine; Phase 2 |
| V-007 | SRS-F-007 | Unit | Request a route using TS-02. | Route is rejected. Locks, points and signals remain unchanged. | Interlocking engine; Phase 2 |
| V-008 | SRS-F-008 | Unit | Set a safe route and inspect all required sections and points. | Sections have the route ID in `lockedBy`. Points have required positions. | Interlocking engine; Working sequence step 5 |
| V-009 | SRS-F-009 | Browser | Set and release a safe route while watching the signal and route display. | Signal shows the defined clear aspect and route display becomes active. Release restores the defined stop aspect. | Signals and renderer; Working sequence steps 5 and 9 |
| V-010 | SRS-F-010 | Unit | Load TS-03 and compare train IDs, types and entry times with the timetable. | All trains match the timetable. No unscheduled train appears. | Timetable; Phase 3 |
| V-011 | SRS-F-011 | Unit and long run | Move trains through multiple edges and inspect every transition. | Positions stay on graph edges and direction remains correct. | Train movement; Phase 3 |
| V-012 | SRS-F-012 | Unit | Move a train across section boundaries and inspect occupancy after each boundary. | Occupancy changes at entry and exit and matches train position. | Track circuits and train movement; Phase 3 |
| V-013 | SRS-F-013 | Unit | Inspect a route section before and after the train clears it. | Section remains locked while occupied and is released after clearing. | Route controller; Working sequence step 8 |
| V-014 | SRS-F-014 | Unit and browser | Run platform, siding and through-train scenarios to arrival. | Arrivals are recorded and related signals and route states are correct. | Timetable and train movement; Phase 3 |
| V-015 | SRS-F-015 | Unit and browser | Perform route cancellation, emergency point operation and inspect counters. | Route is released, signal shows the defined stop aspect, and each counter increments once. | Advanced operating rules; Phase 5 |
| V-016 | SRS-F-016 | Browser | Set key out, attempt route setting, then press `ACK`. | Key-out blocks route setting. `ACK` clears the buzzer. | Advanced operating rules; Phase 5 |
| V-017 | SRS-F-017 | Browser | Pause, resume and change speed while a train is moving. | Pause freezes time and progress. Resume continues. Speed changes the rate. | Simulation clock; Components |
| V-018 | SRS-F-018 | Unit | Save and reload TS-01, then load TS-04. | IDs and geometry are preserved. Invalid data is rejected. | Scenario persistence; Phases 1 and 6 |
| V-019 | SRS-F-019 | Browser | Compare rendered component IDs with model IDs and click each control type. | Components map to model IDs. Controls call the interlocking engine. | Browser renderer and controls; Phase 4 |
| V-020 | SRS-N-001 | Unit | Run TS-03 twice with the same seed and operator actions. | Both runs produce the same state sequence. | Guiding rules; Deterministic design |
| V-021 | SRS-N-002 | Automated play loop | Run the simulation and assert safety invariants after every update. | No occupied or conflicting route, off-graph movement or locked-point movement occurs. | Guiding rules; Definition of done |
| V-022 | SRS-N-003 | Browser | Test 1280 px and 390 px widths and toggle Big Screen. | No horizontal document overflow occurs. Big Screen fits the diagram. | Browser renderer; Phases 4 and 6 |
| V-023 | SRS-N-004 | Browser and unit | Apply TS-04 invalid scenario and invalid action. | A clear error appears and valid state remains unchanged. | Tests; Definition of done |
| V-024 | SRS-N-005 | Long run | Run for 10 minutes or 1000 updates with console monitoring. | No JavaScript errors or non-finite state values occur. | Tests; Phase 6 |
| V-025 | SRS-N-006 | Browser accessibility check | Inspect button names and use keyboard navigation for Help and Options. | Buttons have accessible names and keyboard focus. Help and Options open by keyboard. | Browser controls; Phase 4 |

| V-026 | SRS-F-020 | Unit and browser | Load TS-05 and inspect the component catalog. | Every component has an ID, type, geometry and state fields. | Component definitions; Phase 1 |
| V-027 | SRS-F-021 | Unit | Load track sections of each defined track type and one invalid type. | Valid track types and geometry are accepted. Invalid type is rejected. | Track section definitions; Phase 1 |
| V-028 | SRS-F-022 | Unit and browser | Inspect Hauptsignal, Vorsignal, Schutzsignal and Zugdeckungssignal definitions, plus combined main/protection operation and Ersatzsignal mode. | Valid StellwerkSim signal types and modes are accepted. Invalid type is rejected. | Signal definitions; Phase 2 |
| V-029 | SRS-F-023 | Unit | Inspect trains from TS-03 and one invalid train type. | Train types and states are valid. Invalid type is rejected. | Train movement and timetable; Phase 3 |
| V-030 | SRS-F-024 | Unit and browser | Request, lock, activate and release a route. | Route state follows REQUESTED, LOCKED, ACTIVE and RELEASED in order. | Route controller; Working sequence |
| V-031 | SRS-F-025 | Browser | Compare registry IDs with rendered components and controls. | Every rendered component and control resolves to a registry entry. | Browser renderer and controls; Phase 4 |
| V-032 | SRS-N-007 | Unit and browser | Scan scenario types and compare them with the catalog and tests. | Every scenario type has a definition and a verification case. | Component definitions; Phases 1 and 6 |

| V-033 | SRS-F-026 | Browser | Open the editor and create a new layout. | The editor opens and returns a scenario to the simulation engine. | Editor-based layout creation; Phase 4A |
| V-034 | SRS-F-027 | Browser | Drag official StellwerkSim catalog components from the palette onto the canvas. | Each drag creates a unique ID, official catalog type and numeric geometry. No random components or parameters. | Editor-based layout creation; Phase 4A |
| V-035 | SRS-F-028 | Browser | Select, move and delete editor components. | Movement updates geometry and deletion updates graph validation. | Editor-based layout creation; Phase 4A |
| V-036 | SRS-F-029 | Browser and unit | Attempt to start simulation with invalid and valid layouts. | Invalid layout blocks playback. Valid layout starts simulation. | Editor-based layout creation; Phase 4A |
| V-037 | SRS-F-030 | Browser and unit | Save, reload and return to the editor after simulation. | Components and geometry are preserved and the editor reopens. | Editor-based layout creation; Phase 4A |
| V-038 | SRS-N-008 | Browser accessibility check | Perform editor actions using keyboard controls. | Keyboard alternatives work and editor controls have accessible names. | Editor-based layout creation; Phase 4A |

## 5. Traceability and coverage

- SRS requirement IDs: `SRS-F-001` through `SRS-F-030` and `SRS-N-001` through `SRS-N-008`.
- Verification IDs: `V-001` through `V-038`.
- Each SRS requirement maps to exactly one verification case in this plan.
- Each verification case maps back to one SRS requirement and one source-plan section.
- Coverage is complete when all 38 requirement IDs have a passing test case.

## 6. Defect handling

A failed case must record the SRS ID, test ID, steps, actual result, expected result and console evidence. The defect must be fixed and its test rerun before release.

## 7. Editor implementation status

- Editor page: `train-control/index.html` with `editor-catalog.js`, `editor-model.js`, `editor-render.js`, `editor-ui.js` and `editor.css`.
- Catalog: 29 official StellwerkSim element names and 29 official symbol images. 19 entries have verified attributes; 10 entries are explicitly marked `attribute check pending`.
- Track system: six modular track pieces (horizontal, vertical and four quarter curves) in the tray, each with two endpoints, snap placement, automatic endpoint joining and multi-piece chains. Free straight/curve drawing remains available.
- Signals attach to the nearest track automatically and move with that track. Track rendering uses double rails, sleepers and endpoints.
- Implemented: grid snapping, bounds, zoom/pan, connection select/delete, duplicate validation, keyboard connections, multi-select/area tools, group move/delete, block color, undo/redo, unsaved warning, ENR/SW-Wert/Richtung/scale fields, ENR renumbering, five templates, Fahrstraßen routes, preview marker, projects, autosave, change counter and mobile canvas-first layout.
- Real checks performed:
  - Model tests: 15 of 15 passed with `node --test`.
  - Modular tracks: horizontal click placement created G-001 at 300,300; next placement created G-002 at 420,300 and auto-connected endpoint B to A (C-001); curve G-003 auto-connected at C-002.
  - Signal attachment: signal EL-001 placed on curve G-003 attached with `trackId: G-003`; warnings showed only missing ENR.
  - Browser test: 6 track-module buttons rendered, no console errors.
  - Earlier checks for snapping, keyboard connections, templates, routes, preview, projects, undo/redo, area/group editing, zoom/pan, inspector clamp and mobile layout remain passing.
- Limitations: 10 catalog attributes remain pending; five core templates; preview is not an interlocking simulation; row/column insertion is not implemented; modular switch/crossing track pieces are not yet separate track modules.
