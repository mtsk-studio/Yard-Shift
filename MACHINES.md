# Yardshift 0.10.0 machine guide

These figures describe the fictional simulation. They must never be used to plan work, calculate rated capacity or set up equipment.

## Getting started

Open the versioned HTML file in a WebGL 2 browser. Tap the machine name or press **M** to select one of the 48 machines. Each model has its own control list under **Pause → Controls** or **H**. Press **C** for the next operating view. Use **1**, **2** and **3**, or the inspection button, to examine the chassis, operator station and working tool. Drag to look around and scroll or pinch to zoom.

| Control | What happens in the game |
| --- | --- |
| W / S and A / D | Drive and steer a ground vehicle. See the crane section for slewing and boom controls. |
| Shift, Space, K | Use precision mode, brake or set a ground vehicle's parking brake while stopped. |
| B, N, V | Sound the horn, toggle work lights or enable sound effects. The horn action works even when muted. |
| 4 or weather button | Cycle daylight, dusk and rain. Outdoor braking and wind change with conditions. The warehouse stays dry. |
| T or tap gauges | Inspect the machine's live readings. For braking, compare the estimated stop distance at the same speed on several surfaces. |
| Touch | Hold buttons for motion. Tap **Aux** for the second control bank. Choose **Analogue touch stick** in Settings to vary steering and speed continuously. |
| J on supported cranes | Deploy or stow the stabilisers on Atlas AT 60, Summit RT 38, Meridian TC 30 and Mantis SP 8. On touch use Aux → Jacks. On a gamepad use Y. J has other functions on other machines. |
| Standard gamepad | Enable it in Settings. Use the left stick for steering or crane motion and the right stick for tools. LB selects precision, RB brakes, A operates the horn or rigging, X toggles roller vibration and Y changes the amplitude on the roller. Use triggers for reach or excavator slew and the D-pad for carriage or stick adjustments. |

## Two ways to practise

**Helper on** is the default. Guidance includes alignment checks, speed reductions, load and travel interlocks and some automatic interventions. **Helper off** is available from the header, the pause menu or **6**. It clears the coaching prompts. Free operation permits mistakes including shallow pickups and releasing a suspended load. Physical contact, mechanical limits, impacts, exclusion-zone failures and serious incident stops remain active. Use **Restart** for another attempt. The switch stays set when you change machines.

## Reading the instruments

Press **T** or tap the gauges. A temporary gap under a wheel can close again if the machine recovers. If it continues to rotate, the support edge, moving load and momentum affect the fall. Review motion lets you step back through the incident. The impact readings are game estimates. They cannot predict damage to real equipment.

On a crane, compare slack line with a line taking the weight of a rigged load. Taking up slack changes line tension. A grounded load can be attached without its full weight acting on the machine. Track the demand and hoist indicators during pickup. With Helper off, sustained overload can cause hoist failure. Mechanical stops and hydraulic relief still apply. The four cranes with powered jacks begin with them deployed. Watch the support footprint change as the pads come clear.

In this version a low push can move the pallet along the floor and a sufficiently hard strike higher on the load can overturn it away from the contact. After the truck stops, the pallet can keep sliding. When the blades support only part of the base, the balance point affects whether it rolls off a side or forward over the tips. These are simulated consequences and must never be tried with real equipment.

For a useful comparison, choose TITAN and the first drill. In free operation, compare full fork support with a load resting only on a tip or one tine. Watch which way the stack starts to rotate. A high speed approach can hit the pallet before any lifting input. A rack strike can produce anything from local damage to a falling run of stock. The eight main warehouse runs respond to impact energy, direction, contact height and the mass of the rack and contents. The separate practice shelf has rigid supports.

## Choose a work area

- On lift trucks use **Outdoor yard** or **Load a flatbed** in the drill list. The second option is available on 13 models. Relay P20 is limited to low transfers. Use the tool camera to see the contact with the rear of the deck. Full support and partial overhang have different results.
- The original ten cranes include **Steel frame erection**. The specialist rigs have their own bridge hall, helicopter supply area or quay. **Union** uses one operator with a shared travel control and a second hoist adjustment. It does not model two independent operators or lift planning.
- The two excavators have **Wet clay excavation**. Lower the bucket with **Q** and use **U / I** for the stick. Cutting removes material from a local surface grid. Raise and slew to the skip for discharge. Other construction machines offer **Terminal works**.
- Access lifts have a building fitting and a terminal fitting. Move to the marked base, deploy supports if fitted and align the platform. Hold the position for a second. Stow the machine to complete the drill.

## Load lab and motion review

Pick a machine and drill. Press **5**, select the margin in the header or use **Pause → Load lab**. The preview shows the loaded machine in its current pose. **Start test** restarts the selected drill with your settings. Some guided assists are relaxed. Choose **Guided drill** to restore them.

- Select **Rated**, **Overload** or, for mobile equipment, **Edge test**. Change the load between 5% and 225% of the game reference. On the dozer this changes cutting resistance. On the roller it changes operating load. The crane reference uses the initial pickup radius.
- Ground vehicles have an equivalent cross slope up to 42° either way. Where available, move the centre of the load with the bias slider. On mobile cranes you can reduce the effective support span. These sliders change the forces or support calculation while the floor and outriggers keep their original geometry. The separate **Jacks** command moves the legs and changes the active footprint.
- The dot shows the effective ground reaction. Zero remaining margin means it has reached an edge of the support area. A sustained imbalance can start a rollover. Demand over 100% means the simulated working limit is exceeded. A limiter can stall the motion before a machine tips.
- In the **TITAN T30** first drill, compare a pickup at the rated and overload presets. Add the test stack for a contact test. In a mobile crane compare a pickup at two support spans. Tower, gantry and overhead rigs retain fixed supports. In free operation sustained excess demand can break a simulated hoist.
- After a completed test or incident, open **Review motion**. Scrub the timeline, pause or cycle through quarter, half and full speed. The last eight seconds of sampled poses are available for the current lab or free run. **Done** restores its result.

## Concrete mixer

Pick **Construction → Transit MX 8 → Concrete delivery**. Reverse with **S** until the chute can reach the form. Stop, hold **E** to extend and use **R / F** to swing right or left. The tool camera helps with alignment. Hold **X** to reverse the drum. Watch the speed cross zero before concrete begins to flow. **Z** runs the drum in the mixing direction. Hold **Q** to centre and stow the chute after discharge. In guided operation travel locks while the chute is out.

On touch use **Rev**, **Out**, **Right / Left**, **Pour**, **Mix** and **Stow**. The five exercises cover a straight approach, an offset form, a work zone, a traffic crossing and a terminal apron. The lab caps drum volume at 8 m³ and represents overload by increasing simulated density.

## Three exercises to try

1. **Metro E16, Shared aisle**. Lift the pallet. Stop at the white line, sound the horn when prompted and wait for the crossing truck to clear. The simulator holds the vehicle if it approaches too closely. The same test with a passing mixer is available in the Granite 18.
2. **Atlas AT 60, Crosswind landing**. Watch the windsock. Lower the hook to the rigging, let the line settle, press **G** and hoist. Slew towards B, leaving room to slow the load. The landing surface stands 0.86 m above the simulated yard. Lower and release after the load settles.
3. **Strata EX 22, Hopper loading**. Fill the bucket at A. Lift past the lip before slewing to the hopper, stop the upper carriage and tip over the receiver. Use **U / I** to trim reach. Try the same exercise on wheeled Cobalt to compare motion.

The game has 97 lift-truck drills, 62 crane drills, 55 construction drills and 18 access-lift drills, including variants. Passing vehicles in traffic exercises are scripted. Select Transit MX 8 separately to drive the mixer. Ground response, wind, clearance checks, stabilisation and load handling are approximations. Site procedures and equipment manuals take precedence in real operations.

## Lift trucks

Use **E / Q** for lift, **X / Z** for tilt and **R / F** for reach where fitted. Models with a configurable carriage support **U / I** for side shift and **Y / O** for spacing.

| Machine | Lift in m | Reach in m | Response in the simulator |
| --- | --- | --- | --- |
| TITAN T30 | 2.80 | — | Watch the counterweight swing out as the rear wheels turn. The original T30 has fixed fork centres. |
| Metro E16 | 3.30 | — | A short wheelbase and a wide steering arc let the rear wheel turn sharply. Check the counterweight in tight aisles. |
| Vector R20 | 5.50 | 0.78 | Use the pantograph to advance the fork carriage without advancing the chassis. Retract before travelling. |
| Scout S14 | 2.90 | — | The tiller steers from behind the straddle legs. Watch the small load wheels as they pass each side of the pallet. |
| Atlas H70 | 4.20 | — | Twin front tyres carry a wide chassis. Allow room for the counterweight, and leave time for the slower reverse gear. |
| Terra RT40 | 3.70 | — | Deep tread and a higher cab change your sightline. Use the tool view to judge the approach to each pocket. |
| Orion TH60 | 5.10 | 1.55 | Extending the telescopic boom shifts the load forward. Watch utilisation as you reach or raise the attachment. |
| Nova CB18 | 4.10 | — | This stand-up truck has a short rear overhang. Use creep mode for final alignment before lifting. |
| Extend DR15 | 6.10 | 1.45 | The double-deep linkage travels farther than the single pantograph. Watch the extension reading before you turn. |
| Axis E25 | 3.50 | — | Four-wheel stance and electric braking give a predictable stop. Try side shift to correct a small alignment error. |

## Cranes

The simulation starts with each base set up. Use **E / Q** for hoist and **G** to connect or release once aligned and settled. Free speed is unloaded hook motion in the simulator.

| Machine | Line parts | Free speed in m/s | Response in the simulator |
| --- | --- | --- | --- |
| Atlas AT 60 | 6 | 1.19 | The four-axle carrier stays on its jacks. Watch the winch pay out six parts of line while you lower the block. |
| Summit RT 38 | 4 | 1.09 | The short two-axle chassis supports a faster-turning upper structure. Ease off early to settle the hook. |
| Meridian TC 30 | 4 | 1.27 | The road cab stays fixed while the crane cab turns. Compare the motion of the boom head and the load. |
| Tundra CT 50 | 6 | 1.05 | The crawler base stays planted. Extend the nested boom sections while watching radius and line clearance. |
| Mantis SP 8 | 2 | 1.31 | The compact spider frame has a short working radius and fast slew. Use creep for the final approach. |
| Brutus LC 85 | 8 | 0.93 | The lattice boom has a fixed length. Adjust its angle to change radius and compensate with the eight-part hoist. |
| Kestrel LT 18 | 4 | 1.41 | Use the fixed-length luffing jib to change radius. The long suspension line takes time to settle. |
| Spire HT 12 | 4 | 1.64 | The hammerhead jib stays level. Move its trolley to change radius independently of the hook height. |
| Vertex FT 10 | 2 | 1.77 | The flat-top jib carries a fast trolley and a two-part hoist. Slow down before reaching the pad. |
| Portal G 24 | 4 | 1.05 | The bridge runs on rails while the trolley runs across the span. The two axes replace slewing and luffing. |

## Construction

Use **E / Q** for lift, **X / Z** for curl or blade pitch and **R / F** for excavator slew. On the roller use **F** for vibration and **J** for amplitude.

| Machine | Drive | Speed cap in km/h | Response in the simulator |
| --- | --- | --- | --- |
| Granite 18 | Front steering | 22.3 | The steering axle leads a rigid chassis. Watch the rear discharge lip as the hydraulic body rises. |
| Terra AD 32 | Articulated | 21.6 | The cab and front chassis pivot together. Track the rear body separately as it follows through a bend. |
| Quarry R 65 | Front steering | 18.7 | A heavy rigid frame and large payload extend braking distance. Settle the truck over the pad before tipping. |
| Forge WL 5 | Articulated | 16.6 | The bucket swings with the articulated front frame. Keep it close to the ground during the approach. |
| Lynx S 90 | Differential | 11.7 | Independent drive on each side allows a tight turn. Watch the attachment sweep when pivoting in place. |
| Bobtail CT 14 | Differential | 10.1 | Two tracks counter-rotate on the spot. Allow room for the lift arms and bucket as you change direction. |
| Strata EX 22 | Differential | 5.4 | The upper carriage slews independently of the tracks. Adjust stick reach to change where the teeth enter the pile. |
| Cobalt WX 15 | Front steering | 17.6 | The wheeled base steers with its front axle. Slow the faster upper carriage as the bucket approaches the pad. |
| Ridge D 8 | Differential | 8.6 | Adjust blade pitch and height separately. Travel resistance rises as the cutting edge works the strip. |
| Stride V 12 | Articulated | 10.8 | The front drum follows the articulated frame. Use creep to keep a steady pace and switch vibration off at the end. |
| Transit MX 8 | Twin front steering | 20.3 | Drum reversal takes time. The chute swivels, the contents shift and the truck gets lighter as the form fills. |

## Additional lift trucks

| Machine | Type | Operating differences in the simulator |
| --- | --- | --- |
| Relay P20 | Electric pallet truck | Low-lift pallet mover with a tiller and nose rollers. Use a ground-level destination. |
| Loft OP12 | High-level order picker | The guarded operator station rises with the load. Watch the moving viewpoint and the shrinking margin. |
| Compass M40 | Multidirectional forklift | Use U / I for side shift. Hold J to rotate the wheel sets and travel sideways with W / S. |
| Pivot A20 | Articulated narrow-aisle truck | The mast and front axle turn about the centre joint. Align the forward section before inserting the forks. |

## Specialist cranes

| Machine | Type | Operating differences in the simulator |
| --- | --- | --- |
| Span OH 20 | Overhead travelling bridge | Move the bridge along the hall and the trolley across its span. Watch hook and runway clearance. |
| Union 2 × 12 | Tandem bridge cranes | Two hoists carry one girder. E / Q controls both. Use U / I on Aux to trim the second rope and watch each load share. |
| Kite H9 | Aerial crane · helicopter | Fly left/right with A / D and forward/back with R / F. Use W / S to climb/descend, U / I to yaw, E / Q to winch and 3 to see the sling from above. |
| Tide FC 75 | Floating harbour crane | W / S moves the lattice boom, R / F adjusts its reach, A / D slews and E / Q controls the hoist. Observe list, trim and heave. Press 3 for the ship’s bridge. |

Use **G** to attach or release. In free operation a mid-air release drops the suspended load. The tandem displays are estimates of how the simulated load is shared. Kite uses a simplified flight controller and Tide is moored. Neither can be used for flight training or vessel stability calculations. **C** cycles through the crane cab or pilot seat, the overhead view, the hook and the external camera. **T** opens live instruments. Use **Aux** on a phone for Kite’s yaw controls.

## Access lifts

Use **W / S** and **A / D** to move and steer, **Space** to brake and **Shift** for precision. Open **Aux** on touch for support and elbow controls. The platform payload is adjustable in Load lab.

| Machine | Type | Operating differences in the simulator |
| --- | --- | --- |
| Elevate S8 | Electric slab scissor lift | Raise and lower with E / Q. R / F extends and retracts the deck. |
| Mesa RT 13 | Rough-terrain scissor lift | Set the legs with G on Aux. Raise and lower with E / Q. R / F extends and retracts the deck. |
| Lance T18 | Telescopic boom lift | E / Q raises the boom. R / F changes reach and X / Z slews. Watch basket height, radius and working load. |
| Arc AB 15 | Articulated boom lift | E / Q raises the boom. R / F changes reach and X / Z slews. Use U / I on Aux to move the elbow. Watch basket height, radius and working load. |
| Line TM 20 | Truck-mounted boom lift | E / Q raises the boom. R / F changes reach and X / Z slews. Use G on Aux to deploy or retract the stabilisers. |
| Silk SP 14 | Tracked spider boom lift | E / Q raises the boom. R / F changes reach and X / Z slews. Use U / I on Aux to move the elbow. Use G on Aux to deploy or retract the stabilisers. |
| Pin V7 | Push-around telescopic mast | Push the stowed mast with W / S, steer with A / D and set the legs with G on Aux. Raise and lower with E / Q. Watch the telescoping mast stages. |
| Rise MV 9 | Self-propelled vertical mast | Raise and lower with E / Q. Watch the telescoping mast stages. |
| Hitch TL 12 | Trailer-mounted boom lift | E / Q raises the boom. R / F changes reach and X / Z slews. Use G on Aux to deploy or retract the stabilisers. |

## Fictional physics profiles

These are the parameters of the practice software only. Base mass excludes the simulated payload. Reference is the initial test setting at 100% in drill one. For a crane this changes with working radius, for the dozer it represents cutting resistance and for the roller it represents operating load. Width is the span between front support points. Length is the distance between front and rear support edges. The rear width can be smaller, notably for a pivoting rear axle. Centre height is the initial vertical centre of mass before applying load or tool motion.

| Machine | Base kg | Reference kg | Width m | Length m | Centre height m | Rear / front span |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| TITAN T30 | 4620 | 3000 | 1.10 | 1.66 | 0.66 | 3.5% |
| Metro E16 | 2960 | 1600 | 0.93 | 1.29 | 0.56 | 2.0% |
| Vector R20 | 3830 | 2000 | 1.42 | 1.87 | 0.67 | 32.0% |
| Scout S14 | 1180 | 1400 | 1.39 | 1.70 | 0.41 | 24.0% |
| Atlas H70 | 10300 | 7000 | 1.99 | 2.41 | 0.98 | 6.1% |
| Terra RT40 | 6880 | 4000 | 1.73 | 2.12 | 0.95 | 7.3% |
| Orion TH60 | 7720 | 3200 | 2.04 | 2.75 | 1.05 | 55.0% |
| Nova CB18 | 3360 | 1800 | 0.98 | 1.35 | 0.63 | 3.2% |
| Extend DR15 | 4190 | 1500 | 1.45 | 2.03 | 0.68 | 36.0% |
| Axis E25 | 4270 | 2500 | 1.09 | 1.58 | 0.60 | 4.3% |
| Atlas AT 60 | 48000 | 14448 | 6.52 | 6.70 | 1.82 | 100.0% |
| Summit RT 38 | 32700 | 9915 | 6.32 | 5.41 | 1.94 | 100.0% |
| Meridian TC 30 | 28500 | 7599 | 6.28 | 6.84 | 1.59 | 100.0% |
| Tundra CT 50 | 49600 | 12452 | 4.52 | 5.75 | 1.66 | 100.0% |
| Mantis SP 8 | 8900 | 2823 | 5.74 | 4.58 | 1.06 | 100.0% |
| Brutus LC 85 | 89300 | 22068 | 4.82 | 6.32 | 1.70 | 100.0% |
| Kestrel LT 18 | 115000 | 9419 | 3.94 | 3.94 | 4.78 | 100.0% |
| Spire HT 12 | 98000 | 8396 | 3.86 | 3.86 | 5.43 | 100.0% |
| Vertex FT 10 | 81600 | 7126 | 3.76 | 3.76 | 4.87 | 100.0% |
| Portal G 24 | 54500 | 24000 | 18.26 | 3.16 | 5.95 | 100.0% |
| Granite 18 | 12600 | 18000 | 2.19 | 5.01 | 1.24 | 100.0% |
| Terra AD 32 | 26100 | 32000 | 2.68 | 6.29 | 1.48 | 94.6% |
| Quarry R 65 | 47600 | 65000 | 3.70 | 4.96 | 1.93 | 100.0% |
| Forge WL 5 | 16800 | 5000 | 2.60 | 3.15 | 1.39 | 72.0% |
| Lynx S 90 | 3190 | 900 | 1.54 | 1.16 | 0.78 | 100.0% |
| Bobtail CT 14 | 4750 | 1400 | 1.78 | 1.70 | 0.72 | 100.0% |
| Strata EX 22 | 22300 | 1800 | 2.88 | 3.61 | 1.32 | 100.0% |
| Cobalt WX 15 | 15800 | 1250 | 2.21 | 2.75 | 1.52 | 65.0% |
| Ridge D 8 | 28700 | 4200 | 2.68 | 3.29 | 1.36 | 100.0% |
| Stride V 12 | 11900 | 12000 | 2.15 | 2.93 | 1.32 | 85.7% |
| Transit MX 8 | 13840 | 19200 | 2.14 | 6.01 | 1.29 | 100.0% |
| Relay P20 | 840 | 2000 | 0.72 | 1.88 | 0.32 | 37.0% |
| Loft OP12 | 3510 | 1200 | 1.22 | 1.98 | 0.71 | 37.0% |
| Compass M40 | 6510 | 4000 | 1.89 | 2.41 | 0.84 | 94.0% |
| Pivot A20 | 4910 | 2000 | 1.25 | 2.24 | 0.68 | 37.0% |
| Span OH 20 | 37200 | 20000 | 20.60 | 4.22 | 7.24 | 100.0% |
| Union 2 × 12 | 67000 | 24000 | 20.60 | 4.22 | 8.31 | 100.0% |
| Kite H9 | 11200 | 9000 | Airborne | Airborne | — | — |
| Tide FC 75 | 365000 | 26317 | 10.32 | 19.75 | 2.87 | 100.0% |
| Elevate S8 | 2400 | 350 | 1.04 | 1.75 | 0.62 | 100.0% |
| Mesa RT 13 | 6980 | 610 | 1.97 | 2.75 | 0.96 | 100.0% |
| Lance T18 | 10980 | 270 | 2.12 | 3.52 | 0.89 | 100.0% |
| Arc AB 15 | 7280 | 230 | 1.87 | 3.03 | 0.88 | 100.0% |
| Line TM 20 | 11320 | 320 | 2.18 | 5.20 | 1.18 | 100.0% |
| Silk SP 14 | 3390 | 210 | 1.28 | 2.07 | 0.71 | 100.0% |
| Pin V7 | 481 | 145 | 0.71 | 1.02 | 0.21 | 100.0% |
| Rise MV 9 | 2330 | 210 | 0.92 | 1.28 | 0.32 | 100.0% |
| Hitch TL 12 | 1820 | 195 | 1.51 | 3.02 | 0.68 | 100.0% |
