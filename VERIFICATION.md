# Yardshift 0.11.0 · Test record

## Travel with Helper off

All 48 machines completed their range runs. The browser sent press and release events to the game’s keyboard bindings. The simulation ran in fixed 1/120 second steps with accelerated timing. Each run started from the selected machine’s first scenario. No position, speed, lift or attachment state was assigned to reach a target.

- 560 motion targets reached across 440,596 physics steps. The range table includes reversals, hold points, full turns on continuous axes and driven travel in each direction.
- 10,426 browser poses and 3,939,204 mesh and instance transforms reviewed during the range runs. The separate open-yard pass made 1,541,935 triangle mesh pair checks across 10,426 sampled poses.
- 48 machines had all listed action keys exercised across their travel and work trials.
- All 48 original range sweeps completed without a new contact group. See [Contact review](CONTACTS.md) for the 99 individual fixes and three additional runs per machine. The combined runs use the input bindings directly in Node, without the renderer. The drill setting is 24%, 78% or 165%. The machine can reach an incident before it receives every command.
- Each broad-phase candidate needs more than 2 mm of overlap on the three bounding-box axes. The mesh scan follows changed relative transforms and records first surface contacts. It cannot rule out interference within a combined mesh, brief contact between samples or arbitrary control combinations. The test runs do not exhaust every combination of load, slope, site and pose.

## Working drills and abuse tests

The browser completed 316 additional starts. All 48 normal drills reached their completion criteria. Every machine hit a fixed wall at two speeds. Cranes struck the wall with a suspended object. Ground machines drove into the wall. The faster trial recorded more impact energy for all 48 machines.

Each machine was also exercised with an overload setting and a separate stability challenge. 21 overload runs recorded an incident. Some machines reached relief, continued under load or could not lift the selected weight. The stability runs recorded 34 tipping events, including arrested rolls. A fixed crane and a flying crane can lose a load or suffer a hoist failure without rolling over. There were 12 incidents in the 14 loaded lift-truck cornering runs. All 14 pallet pushes moved the load forward and stayed below the reverse-pitch threshold.

The work trials examined 8,220 poses. No sampled floor or ground-machine wall penetration exceeded 0.5 mm in the applicable work checks. The floating hull is deliberately below the waterline. The wall and floor measurements are separate from internal component contact.

## Reproduction

- 657 Node tests passed. The suite includes full-stroke checks, stop reversal, obstructed supports, articulation, load handling, overload and tipping tests.
- The standalone HTML and gallery were checked offline in a local Chromium browser. Touch controls were checked with emulated viewports. Physical phone performance was not measured.
- In the source package, run `npm ci`, then `npm test` and `npm run build`. Run `npm run check:operation`, `npm run check:range`, `npm run check:contacts`, `npm run check:coupled` and `npm run check:report` sequentially. Install Chromium for Playwright or set BROWSER_EXE to a compatible browser. Per-machine retests replace earlier rows by machine ID. The verification directory contains the latest measurements and images.
- See [Travel and contact review](RANGE.md) and [Working trials](PHYSICS.md) for the measurements for each machine.

These are simulation outcomes with fictional limits. They cannot establish structural safety, rated capacity, a safe operating procedure or operator competence.
