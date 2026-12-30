# Yardshift design references

This prototype takes cues from UK and US guidance. It has no declared jurisdiction, regulatory approval, real-machine load charts or validated training curriculum. A safety lead should define the applicable jurisdiction, workplace rules and equipment manuals before evaluating it for instructional use.

## Warehouse

The three stages of operator development described by HSE include job-specific practice and supervised familiarisation. Yardshift covers only part of basic control familiarisation. The game keeps separate selectable machines and never issues a certificate or a pass for real-world operation. [HSE lift-truck training](https://www.hse.gov.uk/workplacetransport/lift-trucks/lift-truck-training.htm)

Rear swing, visibility, travel, load stability, picking up a pallet and controlling tilt are distinct concerns. The simulator uses a front-axle reference for rear-steering trucks, a low approach, pallet-pocket tests, tilt limits, raised-load restrictions, a work camera and a worker crossing. The damaged-fork question tests the decision to stop and report. [OSHA powered industrial trucks, 1910.178](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.178) and [OSHA traveling and maneuvering](https://www.osha.gov/etools/powered-industrial-trucks/operating-forklift/traveling-maneuvering)

Different footprints, wheel arrangements and turn response are useful for comparing conventional trucks with compact electric and reach-truck layouts. The units in the application have synthetic tuning. [Toyota electric lift trucks](https://www.toyotaforklift.com/lifts/electric-motor-rider-forklifts/core-electric-forklift) and [Toyota three-wheel forklift](https://www.toyotaforklift.com/lifts/electric-motor-rider-forklifts/3-wheel-electric-forklift)

## Cranes

The design separates hook alignment, vertical clearance, movement and landing. The rigging control checks position and settling. The practice stop discourages lateral dragging, and the safety check asks about missing capacity information. Real lifts require the relevant configuration, verified total load and manufacturer procedures. [OSHA crane operation, 1926.1417](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1417) and [OSHA crane hazards](https://www.osha.gov/green-jobs/green-roofs/cranes-derricks)

Liebherr's technical data illustrates why capacity should be considered together with radius and boom configuration. The application uses an illustrative moment limit for rotating cranes. It cannot calculate permissible lifts or simulate outrigger support on actual ground. [Liebherr LTM 1030-2.1 technical data](https://www.liebherr.com/en-ca/p/ltm103021-4678813)

## Construction

The third practice setting adds a person crossing a route or leaving a work area. The site layout, safety questions and stop feedback reflect concerns about pedestrian segregation, reversing, slewing and ground conditions. The game uses a scripted pedestrian and an automatic interlock. [HSE Health and safety in construction, HSG150](https://www.hse.gov.uk/pubns/priced/hsg150.pdf) and [HSE vehicles on construction sites, HSG144](https://books.hse.gov.uk/gempdf/hsg144.pdf)

Caterpillar's machine specifications informed the scale of the excavator and the relatively slow tipper body cycle. The game's excavator follows a coordinated boom path with independent stick adjustment and bucket curl. The body, cylinders, tracks and wheels use analytic joint positions. No force-based soil, tyre or hydraulic model has been validated. [Cat M320 specifications](https://www.cat.com/en_AU/products/new/equipment/excavators/wheel-excavators/126923.html) and [Cat 735 body specifications](https://www.cat.com/en_PH/products/new/equipment/articulated-trucks/three-axle-articulated-trucks/15969819.html)

## Scope of the physics update

The force, braking, drive, hydraulic, damping and line-speed profiles are original tuning choices for this exercise. They do not come from a manufacturer. The rear- and front-steer rigs use bicycle kinematics. The articulated rigs use a simplified joint-curvature relation. Differential drive allows in-place turns. The crane model projects the load onto a changing-length spherical pendulum at each integration step. It approximates take-up, a taut line and ground support. It does not solve rope elasticity, slack, snatch loading, outrigger ground pressure, multi-body contacts or structural deflection. Exercise load, utilisation and grip limits are synthetic. Guided pickups, swept pocket checks, bucket filling and the compaction strip are game mechanics.

## Stability and mixer changes in 0.4.0

The forklift model draws on load moment, the stability triangle and dynamic stability. Yardshift approximates the support area using a tapered polygon with a narrow rear support for a pivoting axle. The game estimates shifts under braking, steering and changes in load position. [OSHA 1910.178 Appendix A](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.178AppA)

The crane model distinguishes the hoist limit from the support available at the base. A pick can lose support as radius and bearing change. The game's pickup curves, limiters and support settings are invented. [OSHA crane and derrick guide](https://www.osha.gov/sites/default/files/publications/OSHA3433.pdf#page=48)

A raised tipping body, material remaining to one side and cross slope are modelled separately so their effects can be compared. The ground reaction graph is a simulator diagnostic. [HSE workplace transport guide, p. 33](https://www.hse.gov.uk/pubns/priced/hsg136.pdf#page=33)

The rear-discharge truck uses a tilted rotating drum and movable chute. Controls, interlocks, speeds, flow, fill behaviour and geometry are illustrative. [Liebherr truck mixer brochure](https://www-assets.liebherr.com/media/bu-media/lhbu-lmt/lmt_bt_brochures/lmt_bt_brochures_truck_mixer/liebherr-truck-mixer-generation-05-en.pdf#page=6)

These sources provide design context. No manufacturer or regulator has validated the simulator or its exercises.

## Conditions and interaction

Traffic drills adapt the route separation and visibility themes of HSE's HSG144 and HSG150, cited above. The exercise-specific white line, horn prompt and automatic hold are game rules. They do not prescribe a traffic control sequence for a real site. Crossing vehicles follow a scripted route. The player can separately select the Transit MX 8 mixer.

The simulator limits combined braking and lateral demand using an illustrative grip budget. Wet ground and steel strips reduce available grip. Axle contacts are averaged, the body responds with damped pitch and roll and a shallow visual displacement represents soil contact. The brake distance reading excludes operator reaction time. It is an instantaneous estimate at the current surface and speed. It is unsuitable for setting real following distances.

Outdoor wind varies with time. A quadratic drag estimate uses relative velocity, projected area and moving mass. The windsock follows the same wind vector. Rope motion, frame flexibility and lifting limits are still simplified. The fourth crane exercise always includes gusts, even in daylight. Weather selection is a practice variable and cannot establish safe conditions for a real lift.

## Free operation and new work areas in 0.5.0

The effect of load position on the combined centre of gravity informed the support model. The simulated tine contact area, slip response and rack damage curves are original approximations. The rack calculations cannot establish whether racking is safe after any contact. [OSHA powered truck stability](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.178AppA) and [HSE warehousing safety](https://www.hse.gov.uk/pubns/indg412.pdf#page=5)

The bridge models distinguish travel from hoisting. The tandem exercise shows unequal support reactions on a shared load. Real multi-crane operations have planning and supervision requirements beyond the game. [OSHA overhead and gantry cranes](https://www.osha.gov/node/45951) and [OSHA multiple-crane lifts](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1432)

The original harbour model added heave and list. Version 0.7.0 replaces its carrier and updates both specialist simulations as described below. Vessel stability, aviation procedures, full flight dynamics and site-specific hazards are outside the model. [OSHA floating cranes](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1437) and [OSHA helicopter operations](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.551)

The access fleet distinguishes vertical travel, articulated and straight booms, mobile bases and stabilised equipment. The simulated platforms have fictional working envelopes. No exercise assesses fall protection, ground bearing capacity or overhead electrical clearance. [IPAF equipment categories](https://www.ipaf.org/en-us/resource-library/ipaf-categories) and [OSHA aerial lift guidance](https://www.osha.gov/sites/default/files/publications/AERIAL_LIFTS.pdf#page=1)

## Mechanical response in 0.6.0

The vehicle parameters in src/mechanics.js were chosen for this simulation. Their purpose is to give loads and machines different responses to the same inputs. We do not have validated force traces, brake curves, rollover trials, contact measurements, or manufacturer data for these fictional machines.

The ground model follows a resultant load across a support polygon and integrates angular velocity about a support edge. A short unloading pulse can reverse before there is enough kinetic energy to carry the centre of mass over the edge. For a larger disturbance the vehicle pivots and can slide, spill material or lose a pallet. The support plane limits are estimated from rendered geometry. The helper and incident systems are separate from the pressure relief and stability states.

To regenerate the stowed side profiles, run `node scripts/side-support.mjs` after installing the browser dependencies. The script projects each model's vertices onto its left and right fall planes and samples the side orientations from 50° to 106° at 0.2° intervals. It saves estimated contact orientations in work/side-support.json for review before importing them into src/side-support.json. For raised or extended equipment the tilt model applies additional corrections. The renderer also checks the current pose against the floor. This is an approximation of whole-body support. It does not predict structural deformation.

The pulley and pendulum calculations include line slack, relative motion and accumulated overload. Load charts and elapsed time to failure are invented for the exercise. See [machine trials](PHYSICS.md) and [verification](VERIFICATION.md).

## Air crane and floating crane, 0.7.0

- [Erickson S-64 fleet](https://ericksoninc.com/s-64-fleet/) shows the placement of twin turbines, the forward cabin, long tail, landing gear and open lifting area. These informed the silhouette and layout of the original Kite H9.
- The [FAA Helicopter Flying Handbook](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook) and [chapter 2 on aerodynamics](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook/hfh_ch02.pdf) informed the thrust-vector, hover power and weight-transfer concepts. The controller and coefficients were designed for Yardshift.
- Heerema’s [Sleipnir](https://www.heerema.com/heerema-marine-contractors/fleet/sleipnir) and [Thialf](https://www.heerema.com/heerema-marine-contractors/fleet/thialf) show dedicated crane vessels, integrated lifting machinery, separate living and control structures, elevated booms, deck fittings, winches and rigging. Tide is an original, much smaller single-boom harbour vessel. It has no wheels or tracks. The simplified roll, pitch and heave calculations use fictional hull parameters.

Online photographs were reviewed for geometry and layout only. The models, materials, instruments, wave shader and vegetation were created locally. The simulation loads without external images, data feeds or runtime web access.

## Artwork

The primary model comes from the user's [MTSK Studio 3D Models repository](https://github.com/mtsk-studio/3D-Models). The local GLB has been preserved byte for byte. The model is supplied under the permission in the repository's Usage section. The remaining 47 vehicles are procedural models designed for this prototype, with shared components and different configurations. Manufacturer names in this document identify reference sources only. See [asset and software notices](public/NOTICES.txt).
