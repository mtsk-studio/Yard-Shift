# Yardshift 0.11.0

Yardshift is a WebGL 2 practice yard with 48 controllable machines and 232 drill selections. It opens at the controls of the MTSK Studio TITAN T30. The portable build runs offline.

**For simulation only.** Physics profiles, limits, failure thresholds and load labels are fictional. This software cannot establish whether a lift, impact, ground condition or work method is safe. It cannot qualify an operator. See [design references](RESEARCH.md) and [test coverage](VERIFICATION.md).

The [contact review](CONTACTS.md) maps each of the 99 original findings to its repair and shows 144 combined-control runs. See [Travel and contact review](RANGE.md) and [Helper-off trials](PHYSICS.md) for measurements from all 48 machines. The [earlier fleet update](FLEET-UPDATE.md) describes the previous visual changes.

## Start

Open the versioned HTML file in a hardware-accelerated WebGL 2 browser. If a phone opens a file preview, open the hosted web build instead. Landscape gives touch controls more space. The web archive contains a static site. Serve its extracted contents from one directory, with index.html at the root.

- **M** or tap the machine name to open Lift trucks, Cranes, Construction or Access lifts. Choose a machine, then a drill. The shortcuts above the drill list start the extra work areas directly.
- **Helper** or **6** switches between guided and free operation. The switch remembers your preference where browser storage is available. It also appears in Pause.
- **T** opens the instruments. With Helper off, look at wheel lift, brakes, line slack and load demand as applicable. **J** or **Aux → Jacks** toggles the outriggers on Atlas AT 60, Summit RT 38, Meridian TC 30 and Mantis SP 8. These four cranes start supported.
- **H** lists the selected machine’s controls. On a touchscreen use **Aux** for secondary functions. Settings includes an analogue stick and optional gamepad input.
- **5** opens Load lab. Select another test mass, balance or support setting and restart the drill. Guided drill returns to the normal assisted setup.
- **C** changes operating view. Drag to orbit, pinch or scroll to zoom. **1**, **2** and **3** open the three inspection cameras. **4** cycles conditions. Tap the gauges to open live instruments.
- Use **Review motion** after an incident or recorded run to slow or scrub the last eight seconds. Movement and risk indicators describe the simulated event.

Open the HTML with a `#skyhook` or `#harbour` fragment to start directly in the aircraft or on the crane vessel. From any machine press **M** and select **Cranes**. The usual entry without a fragment still starts at TITAN.

## Try these comparisons

1. Compare a centred TITAN pickup with a short insertion and a single tine in free operation. Watch the support change, the direction of rotation and whether the load slides. Compare a light contact with a faster strike on one of the eight stocked warehouse rack runs.
2. Choose **Load a flatbed** on the TITAN or Orion TH60. Carry a pallet through the shutter and position it over the rear of the truck. Use the overhead or tool view to judge how far the load projects over the edge.
3. Choose **Union** for two overhead hoists sharing a girder. Compare equal rope lengths and a trimmed second line. **Kite** is an aerial crane with a powered longline and flight controls. **Tide** operates from a moored crane vessel. See the [two specialist sites](AIR-SEA.md) for updated controls and example results.
4. Choose **Strata** or **Cobalt** and **Wet clay excavation**. Cutting the bank changes its surface. Lift, swing and empty the bucket into the skip. **Transit MX 8** has a separate drum, folding chute, powered discharge and receiving form.
5. Choose an access lift. Reach an inspection fitting and return to the stowed position. Compare a scissor lift, a mast and a boom with an elbow. The platform controls and supports depend on the selected machine.

See the [machine guide](MACHINES.md) for profiles and controls. The [physics report](PHYSICS.md) compares the trial results for all 48 machines.

## Source and verification

Use a recent Node.js release with npm. From the extracted source directory run `npm ci`, then `npm run dev`. Run `npm run build` for `dist/` and the self-contained `portable/Yardshift.html`. Use `npm run preview` for a local web preview. `npm run phone` binds preview to the network for testing on a trusted LAN.

- `npm test` runs the numerical and drill checks. `npm run check:stress` exercises every model with four combinations of mass, load bias, support and slope.
- `npm run check:operation` exercises normal drill controls, compares two contact speeds, stresses loads and stability and captures browser frames. `npm run check:range` operates all 48 machines through their travel targets in the browser. `npm run check:travel` runs the same sequence on open ground without the renderer. `npm run check:contacts` checks moving triangle pairs separately. `npm run check:coupled` tests overlapping movements at three different load settings. Run the browser, operation, contact and coupled passes before generating a fresh report. `npm run check:report` builds the test viewer and opens it offline.
- Browser tests use Playwright. Install Chromium with `npx playwright install chromium` or set `BROWSER_EXE` to a compatible executable. Build first for offline tests. Run `npm run check:touch`, `npm run check:browser`, `npm run check:lab`, `npm run check:mixer` and `npm run check:site` separately.
- `npm run check:worksites` and `npm run check:inspect` render development-build captures into `work/`. `npm run thumbnails` regenerates the equipment library images. These scripts use temporary local servers.
- `npm run check:clearance` captures the stowed, actuated, component and operator views on the 46 machines in the fleet update. Pass machine IDs after `--` to limit the run. `node scripts/push-proof.mjs` records two identical forward inputs on TITAN with different contact heights.
- The verification directory contains test logs, WebP frames and raw traces. Rebuild the inspection page from the included data with `node scripts/run-report.mjs`. Put the new HTML next to the versioned simulator for the launch link. See [software and model notices](public/NOTICES.txt).

## Simulation boundaries

The simulation uses fixed steps, simplified contact shapes, support geometry, traction and load moments. Fork contact sampling, line tension, rack yielding, tipping and soil removal are teaching approximations. The static environment includes decorative details without individual collision shapes. A serious incident stops the exercise and offers review. Helper off removes coaching and selected protective checks. Mechanical travel, contact, controls and incident stops still apply. The suite checks repeatability and software behaviour. It has no manufacturer calibration, independent validation or certification.
