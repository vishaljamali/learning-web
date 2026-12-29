# Freudenstadt Track Layout Specification

**Document ID:** LAYOUT-FR-001  
**Status:** Draft — approximate visual digitization  
**Source:** `Freudenstat.pdf`

## Canvas and coordinate system

- Canvas: **1728 × 660 source-image pixels**.
- Origin: top-left `[0, 0]`.
- x increases right; y increases downward.
- Absolute positions are source-image pixel coordinates.
- Relative positions are calculated from the referenced track band or canvas origin.
- No scale bar or real-world dimension data is present. Therefore lengths are **pixel lengths, not meters**.

## Track bands

| ID | y | Start x | End x | Length px | Confidence |
| --- | ---: | ---: | ---: | ---: | --- |
| TB-01 | 30 | 190 | 1640 | 1450 | approximate |
| TB-02 | 100 | 0 | 1728 | 1728 | approximate |
| TB-03 | 160 | 0 | 1728 | 1728 | approximate |
| TB-04 | 210 | 0 | 1728 | 1728 | approximate |
| TB-05 | 306 | 0 | 1728 | 1728 | approximate |
| TB-06 | 330 | 0 | 1728 | 1728 | approximate |
| TB-07 | 426 | 0 | 1728 | 1728 | approximate |
| TB-08 | 498 | 0 | 1728 | 1728 | approximate |
| TB-09 | 546 | 0 | 1728 | 1728 | approximate |
| TB-10 | 642 | 0 | 1728 | 1728 | approximate |

## Named location register

Positions are approximate visual reads. Band assignments marked with `/` or `verify` require confirmation.

| ID | Name | Type | Absolute x/y | Relative position | Track band |
| --- | --- | --- | --- | --- | --- |
| LOC-01 | Horb | station | 190, 40 | dx=0, dy=10 from TB-01 | TB-01 |
| LOC-02 | Wildbad | station | 1640, 45 | dx=1450, dy=15 from TB-01 | TB-01 |
| LOC-03 | Schopfloch (TSPF) | station | 800, 85 | dx=800, dy=-15 from TB-02 | TB-02 |
| LOC-04 | Domstetten | station | 1400, 90 | dx=1400, dy=-10 from TB-02 | TB-02 |
| LOC-05 | TF5 Wende | turnback | 1100, 150 | dx=1100, dy=-10 from TB-03 | TB-03 |
| LOC-06 | Freudenstadt Industrie | industry | 400, 220 | dx=400, dy=10 from TB-04 | TB-04 |
| LOC-07 | Friedrichsthal (b. FDS) | station | 300, 320 | not confirmed | TB-05/TB-06 |
| LOC-08 | Freudenstadt Hbf (TFS) | station | 800, 250 | not confirmed | TB-04/TB-05 |
| LOC-09 | Freudenstadt Stadt (TFSS) | station | 1100, 250 | not confirmed | TB-04/TB-05 |
| LOC-10 | TFSS Wende | turnback | 1400, 210 | dx=1400, dy=0 from TB-04 | TB-04 |
| LOC-11 | Schulzentrum | stop | 1600, 210 | dx=1600, dy=0 from TB-04 | TB-04 |
| LOC-12 | Heselbach (RHBA) | station | 600, 390 | dx=600, dy=-36 from TB-07 | TB-07 |
| LOC-13 | Forbach | station | 20, 425 | dx=20, dy=-1 from TB-07 | TB-07 |
| LOC-14 | Klosterreichenbach | stop | 100, 405 | dx=100, dy=-21 from TB-07 | TB-07 |
| LOC-15 | Baierbrunn Schule | stop | 650, 405 | dx=650, dy=-21 from TB-07 | TB-07 |
| LOC-16 | Baierbrunn (RBSN) | station | 1400, 390 | dx=1400, dy=-36 from TB-07 | TB-07 |
| LOC-17 | Loßburg-Rodt | stop | 700, 480 | dx=700, dy=-18 from TB-08 | TB-08 |
| LOC-18 | Alpirsbach (RALP) | station | 1100, 540 | dx=1100, dy=-6 from TB-09 | TB-09 |
| LOC-19 | Schiltach-Mitte | stop | 400, 610 | dx=400, dy=-32 from TB-10 | TB-10 |
| LOC-20 | Schiltach (RSCH) | station | 800, 610 | dx=800, dy=-32 from TB-10 | TB-10 |
| LOC-21 | Schenkenzell | stop | 1400, 550 | dx=1400, dy=4 from TB-09 | TB-09 |
| LOC-22 | Hausach | station | 1600, 650 | dx=1600, dy=8 from TB-10 | TB-10 |
| LOC-23 | Abstelllage | siding | 1100, 180 | not confirmed | TB-03/TB-04 |

## Component definitions and required fields

- Every component must have `id`, `type`, `name`, `geometry` and `state`.
- Signals require an ID, StellwerkSim signal type, x/y position, scenario-defined aspect and operating mode. The authoritative type catalog is in the SRS.
- Points/switches require an ID, type, x/y position, normal/reverse branches and lock state.
- Track sections require an ID, type, polyline, length and occupancy/lock state.
- Trains require an ID, type, current edge, direction, progress and state.

## Unresolved items

- Exact signal and switch numbers are not reliably readable at this image resolution.
- The complete signal/switch count and exact track graph are not established by this PDF alone.
- Real-world track lengths in meters cannot be calculated without a scale or layout export.
- Band assignments and small component positions must be verified before implementation.

## Required next input

Provide a higher-resolution source image or a StellwerkSim layout export to complete the per-component register and exact geometry.

## Machine-readable data

See `freudenstatt-layout.json` for the canvas, track bands, named locations, relative positions and limitations.
