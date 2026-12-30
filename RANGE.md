# Yardshift 0.11.0 · Travel and contact review

All 48 runs used keyboard events in the simulator with Helper off. The machines reached 560 travel targets across 440,596 fixed simulation steps. The separate work trials cover 316 starts with load handling, impacts, overload, stability and movement. See the offline Trials viewer for images, timing and control sequences.

## How to read the measurements

The range run uses the first drill. Simulated time advances at 120 steps per second. Position, attachment and operating speed come from the controls. Loads are set to 12% for free travel and 100% for the mixer pour. Continuous rotation is exercised through full turns where available. Endpoints for hoist, boom and access travel depend on the current geometry. A steering target is a steering command angle. A flight altitude target is a setting on the flight controller. Travel percentages describe simulated stroke.

The browser checked 3,939,204 mesh and instance transforms in 10,426 sampled poses. The motion column counts changing local transforms. One may drive a whole assembly. The ground column measures the largest sampled penetration below ground in millimetres. The vessel hull is intentionally submerged.

An independent open-yard scan sampled 10,426 poses and made 1,541,935 triangle mesh pair tests. It uses a 2 mm broad-phase overlap gate and tests pairs with changing relative transforms until their first detected surface intersection. Contacts are grouped by parent names within each machine. The last two columns separate new contact groups from those also detected at rest. Pins, rollers, chain wheels, cylinder rods and telescoping joints can all register. Some contacts may be visible clipping. Zero new contacts does not prove that a model is clear.

| Machine | Targets | Browser poses | Motion | Ground mm | Mesh pair tests | New groups | At rest |
|---|---:|---:|---:|---:|---:|---:|---:|
| TITAN T30 | 9 | 100 | 68 | 0.31 | 12950 | 0 | 26 |
| Metro E16 | 17 | 147 | 19 | 0.00 | 1789 | 0 | 39 |
| Vector R20 | 21 | 197 | 37 | 0.00 | 4438 | 0 | 33 |
| Scout S14 | 17 | 185 | 22 | 0.00 | 4093 | 0 | 29 |
| Atlas H70 | 17 | 187 | 22 | 0.00 | 3980 | 0 | 40 |
| Terra RT40 | 17 | 170 | 20 | 0.00 | 2476 | 0 | 33 |
| Orion TH60 | 21 | 239 | 18 | 0.00 | 7825 | 0 | 14 |
| Nova CB18 | 17 | 157 | 20 | 0.00 | 2081 | 0 | 45 |
| Extend DR15 | 21 | 231 | 55 | 0.00 | 7092 | 0 | 35 |
| Axis E25 | 17 | 145 | 20 | 0.00 | 1661 | 0 | 39 |
| Atlas AT 60 | 11 | 410 | 57 | 0.00 | 112688 | 0 | 21 |
| Summit RT 38 | 11 | 379 | 55 | 0.00 | 90428 | 0 | 20 |
| Meridian TC 30 | 11 | 357 | 57 | 0.00 | 99579 | 0 | 19 |
| Tundra CT 50 | 9 | 372 | 23 | 0.00 | 98759 | 0 | 17 |
| Mantis SP 8 | 11 | 311 | 55 | 0.00 | 60155 | 0 | 20 |
| Brutus LC 85 | 7 | 386 | 25 | 0.00 | 66989 | 0 | 22 |
| Kestrel LT 18 | 7 | 553 | 25 | 0.00 | 97394 | 0 | 20 |
| Spire HT 12 | 6 | 476 | 18 | 0.00 | 54175 | 0 | 13 |
| Vertex FT 10 | 6 | 402 | 18 | 0.00 | 52150 | 0 | 13 |
| Portal G 24 | 6 | 162 | 43 | 0.00 | 31461 | 0 | 11 |
| Granite 18 | 6 | 157 | 25 | 0.00 | 11559 | 0 | 11 |
| Terra AD 32 | 6 | 170 | 24 | 0.00 | 6468 | 0 | 16 |
| Quarry R 65 | 6 | 182 | 21 | 0.00 | 11453 | 0 | 9 |
| Forge WL 5 | 8 | 92 | 23 | 0.00 | 3834 | 0 | 21 |
| Lynx S 90 | 8 | 83 | 18 | 0.00 | 3652 | 0 | 18 |
| Bobtail CT 14 | 8 | 87 | 196 | 0.00 | 39472 | 0 | 16 |
| Strata EX 22 | 12 | 197 | 234 | 0.00 | 55721 | 0 | 22 |
| Cobalt WX 15 | 12 | 169 | 24 | 0.00 | 12862 | 0 | 20 |
| Ridge D 8 | 8 | 93 | 223 | 0.00 | 28851 | 0 | 12 |
| Stride V 12 | 6 | 77 | 11 | 0.00 | 2311 | 0 | 9 |
| Transit MX 8 | 11 | 220 | 27 | 0.00 | 57461 | 0 | 10 |
| Relay P20 | 17 | 139 | 21 | 0.00 | 444 | 0 | 9 |
| Loft OP12 | 17 | 196 | 32 | 0.00 | 1660 | 0 | 33 |
| Compass M40 | 19 | 187 | 22 | 0.00 | 1180 | 0 | 28 |
| Pivot A20 | 17 | 181 | 25 | 0.00 | 1338 | 0 | 29 |
| Span OH 20 | 6 | 152 | 20 | 0.00 | 13730 | 0 | 2 |
| Union 2 × 12 | 9 | 220 | 40 | 0.00 | 35792 | 0 | 2 |
| Kite H9 | 12 | 285 | 3 | 0.00 | 15971 | 0 | 3 |
| Tide FC 75 | 9 | 297 | 11 | Water | 149647 | 0 | 7 |
| Elevate S8 | 8 | 109 | 47 | 0.00 | 6636 | 0 | 16 |
| Mesa RT 13 | 10 | 143 | 98 | 0.00 | 14504 | 0 | 22 |
| Lance T18 | 12 | 225 | 30 | 0.00 | 34357 | 0 | 7 |
| Arc AB 15 | 15 | 222 | 34 | 0.00 | 27206 | 0 | 10 |
| Line TM 20 | 14 | 255 | 81 | 0.00 | 71620 | 0 | 11 |
| Silk SP 14 | 17 | 265 | 214 | 0.00 | 76297 | 0 | 15 |
| Pin V7 | 8 | 116 | 61 | 0.00 | 1965 | 0 | 5 |
| Rise MV 9 | 6 | 94 | 14 | 0.00 | 1262 | 0 | 3 |
| Hitch TL 12 | 14 | 247 | 74 | 0.00 | 42519 | 0 | 10 |

Across the fleet, 0 new contact groups were recorded. 48 machines had no new group in this sequence. The source archive includes the first observed pose, part names and approximate intersection point for further review. Surface sampling can miss fast passes, overlaps within a combined mesh, full containment and combinations of controls outside the tested paths.

## Changes in this version

The [contact review](CONTACTS.md) lists the geometry changes for all 99 original groups. The follow-up pass also covers moving hose geometry, combined mast controls, raised and folded support feet, the loader wrist, rotating trusses and material inside the buckets.

This simulator uses fictional geometry and load profiles. It cannot validate real-world capacities, lift plans or safe operation.
