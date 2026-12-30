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
- Catalog: 29 official StellwerkSim element names and 29 official symbol images. 19 entries have verified attributes; 10 entries are explicitly marked `attribute check pending` and have no invented values.
- Implemented: grid snapping and bounds, straight and curved three-point track, track endpoints, connection select/delete, duplicate connection validation, keyboard Enter/Space connections, multi-select and area selection, group movement/deletion, block color, undo/redo, unsaved-change warning, ENR/SW-Wert/Richtung/scale fields, ENR renumbering, five core templates, Fahrstraßen route discovery and deletion, preview marker animation, named projects, autosave draft, change counter, zoom/pan and mobile canvas-first ordering.
- Real checks performed:
  - Model tests: 12 of 12 passed with `node --test`, including curves, duplicate connections, route integrity, ENR and bounds.
  - Browser startup: no console errors; 29 catalog items and 29 palette thumbnails present.
  - Straight and curved tracks: points snapped to the 20-pixel grid; endpoints and computed lengths created.
  - Keyboard connection: Enter on focused components created a connection.
  - Connections: list deletion and undo passed; duplicate pairs are rejected by validation.
  - Templates: all five templates inserted with valid components and connections.
  - Routes: Find Routes created 2 routes; selecting a route and Preview Route added and animated a preview marker.
  - Projects: non-empty project Save, New and Load restored 3 components; undo/redo and project revision checks passed.
  - Inspector: off-canvas X=-500 was clamped to 20; validation and warnings updated.
  - Area/group tools: rectangle selection, group movement and group deletion passed.
  - Zoom/pan: viewBox changed correctly and Reset View restored the default view.
  - Mobile: at 390 x 844 the canvas panel started at y=384, visible in the first screen, with no horizontal overflow.
- Limitations: 10 catalog attributes remain pending; five core assemblies are implemented instead of the full official assembly library; route preview is not an interlocking simulation; pixel-canvas row/column insertion is not implemented.
