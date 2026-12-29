# Software Requirements Specification (SRS)

**Project:** Browser StellwerkSim  
**Document ID:** SRS-STW-001  
**Version:** 1.0  
**Status:** Draft for verification  
**Source plan:** `train-control/REBUILD-PLAN.md`
**Layout reference:** `train-control/FREUDENSTATT-LAYOUT.md` and `train-control/freudenstatt-layout.json` (draft; approximate; not a complete component register)

## 1. Purpose and scope

This SRS defines the requirements for a browser-based railway signal-box simulation. The system must follow the StellwerkSim working principle using a track graph, interlocking, timetable and train movement. The PDF is a visual reference only. The system shall also provide a GUI drag-and-drop editor for creating layouts before simulation playback.

## 2. Requirement conventions

- Each requirement has a unique ID.
- Each requirement has measurable acceptance criteria.
- Each requirement links to a verification case and a source-plan section.
- `F` means functional or data requirement. `N` means non-functional requirement.

## 3. Component definitions and types

| Component | Definition | Types | States and parameters |
| --- | --- | --- | --- |
| Track section | A rail segment between two graph nodes. | MainLine, PlatformLoop, Siding, Crossover, BlockSection | id, type, geometry, length, circuitId, occupied, lockedBy, edges |
| Point or switch | A junction connecting track branches. | SinglePoint, CrossoverPoint, GroupPoint | id, type, geometry, position N or R, common, normal, reverse, lockedBy, detected |
| Signal | A wayside device that controls train permission. | Hauptsignal, Vorsignal, Schutzsignal (Rangiersignal/Zwerg), Zugdeckungssignal | id, type, geometry, aspect, routeId, approachLock, operatingMode |
| Train | A vehicle created from a timetable entry. | Express, Passenger, Goods, Shunter | id, type, currentEdge, direction, progress, routeId, state WAIT, RUN or ARRIVED |
| Route | An ordered path between a start signal and an exit signal. | TrainRoute, ShuntRoute | id, type, startSignal, exitSignal, sections, points, state REQUESTED, LOCKED, ACTIVE or RELEASED |
| Track circuit | A section whose occupancy is known. | TrackCircuit | id, occupied, lockedBy |
| Platform | A stopping area for a train. | Platform | id, trackSectionId, stopPosition |
| Endpoint | A track termination or boundary. | BufferStop, BlockBoundary | id, type, geometry |
| Timetable entry | A scheduled train event. | TimetableEntry | trainId, type, entryTime, destination, platform |

Types are scenario-defined. A scenario may use a subset of types, but it may not use an undefined type.

| Layout editor | GUI drag-and-drop editor for creating and modifying scenarios before simulation playback. | DragDropEditor | id, type, canvas, components, selectedComponentId, mode, dirty |

## 4. Required data fields

| Component | Required fields |
| --- | --- |
| Track section | `id`, `type`, `geometry`, `length`, `circuitId`, `occupied`, `lockedBy`, `edges` |
| Point | `id`, `type`, `geometry`, `position` (`N` or `R`), `common`, `normal`, `reverse`, `lockedBy`, `detected` |
| Signal | `id`, `type`, `geometry`, `aspect`, `routeId`, `approachLock`, `operatingMode` |
| Route | `id`, `type`, `startSignal`, `exitSignal`, `sections`, `points`, `state` |
| Train | `id`, `type`, `currentEdge`, `direction`, `progress`, `routeId`, `state` |
| Timetable entry | `trainId`, `type`, `entryTime`, `destination`, `platform` |

Combined main/protection operation is a function, not a separate base signal type. Ersatzsignal is an operating mode for a faulty signal, not a separate signal type.

| Editor session | `id`, `type`, `canvas`, `components`, `selectedComponentId`, `mode`, `dirty` |

Geometry must use numeric canvas coordinates. The reference canvas is 1288 × 465 logical pixels. Curves use polylines; points and signals use x/y coordinates.

## 5. Functional and data requirements

| ID | Requirement | Acceptance criteria | Verification | Plan trace |
| --- | --- | --- | --- | --- |
| SRS-F-001 | The system shall load scenario data containing track sections, points, signals, platforms and numeric geometry. | A valid scenario loads successfully. Missing geometry, duplicate IDs or invalid records are rejected with an error. | V-001 | Scenario data; Phase 1 |
| SRS-F-002 | The system shall represent track connections and allowed travel directions in a graph. | Every edge has valid endpoints. Invalid edges and disallowed direct normal-to-reverse movement are rejected. | V-002 | Track graph; Phase 1 |
| SRS-F-003 | The system shall store and control point state. | Each point has the required fields. A point cannot move while occupied or route-locked. | V-003 | Points and switches; Phases 2 and 5 |
| SRS-F-004 | The system shall store signal state and StellwerkSim signal type. | Each signal has the required fields and starts in its scenario-defined initial aspect. Aspect and operating-mode changes occur only through the interlocking engine. | V-004 | Signals; Phase 2 |
| SRS-F-005 | The operator shall be able to request a route using start-signal and exit-signal buttons. | The two-button sequence creates a route request with the correct signal IDs. | V-005 | Route controller; Working sequence step 2 |
| SRS-F-006 | The interlocking engine shall find routes through the graph. | A valid route is returned only when direction and point constraints are satisfied. Invalid routes are rejected. | V-006 | Interlocking engine; Phase 2 |
| SRS-F-007 | The engine shall reject routes with occupied sections or conflicting locks. | Rejection leaves route locks, point positions and signal aspects unchanged. | V-007 | Interlocking engine; Phase 2 |
| SRS-F-008 | A safe route shall lock its sections and set required points. | Every required section has the route ID in `lockedBy`, and every required point has the required position. | V-008 | Interlocking engine; Working sequence step 5 |
| SRS-F-009 | A cleared route shall update its signal and route display. | The signal shows the scenario-defined clear aspect and the route display becomes active. Release restores the correct stop aspect. | V-009 | Signals and browser renderer; Working sequence steps 5 and 9 |
| SRS-F-010 | Trains shall come from a timetable. | Train IDs, types and entry times match the timetable. No unscheduled random train is created. | V-010 | Timetable; Phase 3 |
| SRS-F-011 | Trains shall move along graph edges with correct direction. | Every train position belongs to a graph edge. Direction is correct after each edge transition. | V-011 | Train movement; Phase 3 |
| SRS-F-012 | Track circuits shall update as trains enter and leave sections. | Occupancy changes at section entry and exit and matches train positions. | V-012 | Track circuits and train movement; Phase 3 |
| SRS-F-013 | Route sections shall be released only after the train clears them. | A section remains locked while occupied and is released after the train clears it. | V-013 | Route controller; Working sequence step 8 |
| SRS-F-014 | Arrival and departure shall update the simulation and timetable. | Platform and siding arrivals are recorded, and related signals and route states are correct. | V-014 | Timetable and train movement; Phase 3 |
| SRS-F-015 | Emergency cancellation and emergency point operation shall update state and counters. | Cancellation releases the route and sets the signal to its scenario-defined stop aspect. Each emergency action increments its counter once. | V-015 | Advanced operating rules; Phase 5 |
| SRS-F-016 | The SM key and buzzer shall control panel access and acknowledgement. | Key-out blocks route setting. `ACK` clears the buzzer indication. | V-016 | Advanced operating rules; Phase 5 |
| SRS-F-017 | The simulation clock shall support pause, resume and speed changes. | Pause stops simulation time and train progress. Resume continues them. Speed changes the update rate. | V-017 | Simulation clock; Components |
| SRS-F-018 | The system shall save and load valid scenario data. | Save/load preserves IDs and geometry. Invalid scenario data is rejected. | V-018 | Scenario persistence; Phases 1 and 6 |
| SRS-F-019 | The browser renderer and controls shall use the same component model as the engine. | Every rendered component maps to a model ID. Every control calls the interlocking engine. | V-019 | Browser renderer and controls; Phase 4 |

| SRS-F-020 | The system shall provide a component definition catalog. | Every component has a unique ID, type, geometry and state fields defined in the catalog. | V-026 | Component definitions; Phase 1 |
| SRS-F-021 | The system shall support scenario-defined track types. | Each track section has a valid type from MainLine, PlatformLoop, Siding, Crossover or BlockSection and numeric geometry. | V-027 | Track section definitions; Phase 1 |
| SRS-F-022 | The system shall support StellwerkSim signal types. | Each signal has a valid type from Hauptsignal, Vorsignal, Schutzsignal (Rangiersignal/Zwerg) or Zugdeckungssignal, plus the scenario-defined aspect and operating mode. Combined main/protection operation is supported as a function. | V-028 | Signal definitions; Phase 2 |
| SRS-F-023 | The system shall define train types and states. | Each train has a valid type from Express, Passenger, Goods or Shunter and state WAIT, RUN or ARRIVED. | V-029 | Train movement and timetable; Phase 3 |
| SRS-F-024 | The system shall define route states and allowed transitions. | Routes use REQUESTED, LOCKED, ACTIVE or RELEASED and follow the working sequence. | V-030 | Route controller; Working sequence |
| SRS-F-025 | The system shall provide a component registry. | Every rendered component and control resolves to a registry ID with type and state. | V-031 | Browser renderer and controls; Phase 4 |

| SRS-F-026 | The system shall provide a GUI drag-and-drop layout editor before simulation playback. | The editor opens, accepts layout creation commands and returns a scenario to the simulation engine. | V-033 | Editor-based layout creation; Phase 4A |
| SRS-F-027 | The editor shall allow components to be dragged from a palette onto the canvas. | Dragging a palette component creates a component with a unique ID, type and numeric geometry. | V-034 | Editor-based layout creation; Phase 4A |
| SRS-F-028 | The editor shall allow selected components to be moved and deleted. | Moving updates geometry; deleting removes the component and updates graph validation. | V-035 | Editor-based layout creation; Phase 4A |
| SRS-F-029 | The editor shall validate the layout before simulation playback starts. | Invalid layouts block playback with errors. Valid layouts allow simulation to start. | V-036 | Editor-based layout creation; Phase 4A |
| SRS-F-030 | The editor shall save and reload layouts and return to the editor after simulation. | Save/load preserves components and geometry. The editor reopens with the saved scenario. | V-037 | Editor-based layout creation; Phase 4A |

## 6. Non-functional requirements

| ID | Requirement | Acceptance criteria | Verification | Plan trace |
| --- | --- | --- | --- | --- |
| SRS-N-001 | Simulation behavior shall be deterministic for the same scenario seed and operator actions. | Two runs with the same seed and actions produce the same state sequence. | V-020 | Guiding rules; Deterministic design |
| SRS-N-002 | Safety invariants shall hold during simulation. | No occupied or conflicting route is allowed; no off-graph movement or locked-point movement occurs. | V-021 | Guiding rules; Definition of done |
| SRS-N-003 | The browser layout shall work on wide screens and phones. | At 1280 px and 390 px widths, the page has no horizontal document overflow. Big Screen fits the diagram. | V-022 | Browser renderer; Phases 4 and 6 |
| SRS-N-004 | Invalid input shall produce a clear error without corrupting state. | Invalid scenario or action shows a message and leaves valid state unchanged. | V-023 | Tests; Definition of done |
| SRS-N-005 | The simulation shall remain stable during a long run. | A 10-minute run or 1000 updates completes without JavaScript errors or non-finite state values. | V-024 | Tests; Phase 6 |
| SRS-N-006 | Controls shall be accessible. | Buttons have accessible names and keyboard focus. Help and Options can be opened by keyboard. | V-025 | Browser controls; Phase 4 |

| SRS-N-007 | Component definitions shall be complete and traceable. | Every component type used in a scenario has a definition and a verification case. | V-032 | Component definitions; Phases 1 and 6 |

| SRS-N-008 | Editor operations shall have an accessible keyboard alternative. | Drag-and-drop actions have keyboard-operable equivalents, and editor controls have accessible names. | V-038 | Editor-based layout creation; Phase 4A |

## 7. Traceability rule

Every requirement ID must appear in the verification plan. Every verification case must reference exactly one SRS requirement and one source-plan section. Coverage is complete only when all requirement IDs have a passing verification case.
