# Yard Shift machine guide

[Back to Yard Shift](../README.md) · [Lift trucks](#lift-trucks) · [Cranes](#cranes) · [Construction](#construction) · [Access lifts](#access-lifts)

All figures describe the simulation. Never use them to select equipment, plan a lift or set real operating limits.

## Controls

| Action | Input |
| --- | --- |
| Choose equipment and a drill | **M** or tap the machine name |
| Show the selected machine’s controls | **H** or **Pause → Controls** |
| Toggle Helper | **6** or the **Helper** button |
| Change load and support settings | **5** or **Load lab** |
| Show live instruments | **T** or tap the gauges |
| Cycle cameras · inspect the frame, cab or tool | **C** · **1**, **2**, **3** |
| Orbit and zoom | Drag, then scroll or pinch |
| Change daylight, dusk or rain | **4** or the weather button |
| Precision control · brake · parking brake | **Shift** · **Space** · **K** when stopped |
| Horn · work lights · sound | **B** · **N** · **V** |
| Extra touch controls | **Aux** opens the second control bank |
| Analogue touch stick or gamepad | Enable in **Settings** |

**Helper on** gives prompts and limits some movements. **Helper off** allows mistakes such as shallow pickups and releasing a suspended load. Mechanical stops, hydraulic relief and serious incident stops still apply.

**Load lab** restarts the drill with the chosen mass, balance or support settings. Watch wheel lift, support margin, load demand and line tension. **Review motion** replays the last eight seconds of a recorded run.

## Lift trucks

Drive and steer with **W / S** and **A / D**. Lift or lower with **E / Q**, tilt with **X / Z** and adjust reach with **R / F**. Where fitted, **U / I** shifts the carriage and **Y / O** changes fork spacing.

Try **Load a flatbed** to carry a pallet from the warehouse to the truck. Use the tool camera to check the fork tips and pallet support. Relay P20 handles low transfers only.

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

### Specialised trucks

| Machine | Type | Operating differences in the simulator |
| --- | --- | --- |
| Relay P20 | Electric pallet truck | Low-lift pallet mover with a tiller and nose rollers. Use a ground-level destination. |
| Loft OP12 | High-level order picker | The guarded operator station rises with the load. Watch the moving viewpoint and the shrinking margin. |
| Compass M40 | Multidirectional forklift | Use U / I for side shift. Hold J to rotate the wheel sets and travel sideways with W / S. |
| Pivot A20 | Articulated narrow-aisle truck | The mast and front axle turn about the centre joint. Align the forward section before inserting the forks. |

## Cranes

Use **E / Q** to hoist or lower and **G** to attach or release. Watch the slack line as the load comes off the ground. **J** or **Aux → Jacks** operates the stabilisers on Atlas, Summit, Meridian and Mantis. These four start on their jacks.

| Machine | Line parts | Free speed in m/s | Response in the simulator |
| --- | --- | --- | --- |
| Atlas AT 60 | 6 | 1.19 | The four-axle carrier starts on its jacks. Watch the winch pay out six parts of line while you lower the block. |
| Summit RT 38 | 4 | 1.09 | The short two-axle chassis supports a faster-turning upper structure. Ease off early to settle the hook. |
| Meridian TC 30 | 4 | 1.27 | The road cab stays fixed while the crane cab turns. Compare the motion of the boom head and the load. |
| Tundra CT 50 | 6 | 1.05 | The crawler base stays planted. Extend the nested boom sections while watching radius and line clearance. |
| Mantis SP 8 | 2 | 1.31 | The compact spider frame has a short working radius and fast slew. Use creep for the final approach. |
| Brutus LC 85 | 8 | 0.93 | The lattice boom has a fixed length. Adjust its angle to change radius and compensate with the eight-part hoist. |
| Kestrel LT 18 | 4 | 1.41 | Use the fixed-length luffing jib to change radius. The long suspension line takes time to settle. |
| Spire HT 12 | 4 | 1.64 | The hammerhead jib stays level. Move its trolley to change radius independently of the hook height. |
| Vertex FT 10 | 2 | 1.77 | The flat-top jib carries a fast trolley and a two-part hoist. Slow down before reaching the pad. |
| Portal G 24 | 4 | 1.05 | The bridge runs on rails while the trolley runs across the span. The two axes replace slewing and luffing. |

### Specialist cranes

| Machine | Type | Operating differences in the simulator |
| --- | --- | --- |
| Span OH 20 | Overhead travelling bridge | Move the bridge along the hall and the trolley across its span. Watch hook and runway clearance. |
| Union 2 × 12 | Tandem bridge cranes | Two hoists carry one girder. E / Q controls both. Use U / I on Aux to trim the second rope and watch each load share. |
| Kite H9 | Aerial crane · helicopter | Fly left/right with A / D and forward/back with R / F. Use W / S to climb/descend, U / I to yaw, E / Q to winch and 3 to see the sling from above. |
| Tide FC 75 | Floating harbour crane | W / S moves the lattice boom, R / F adjusts its reach, A / D slews and E / Q controls the hoist. Observe list, trim and heave. Press 3 for the ship’s bridge. |

### Kite H9 · Mountain supply base

| Input | In-game action |
| --- | --- |
| W / S | Climb or descend |
| A / D | Fly left or right relative to the nose |
| R / F | Fly forward or back relative to the nose |
| U / I | Yaw left or right. Use Aux on touch and the left/right D-pad on a standard controller |
| E / Q | Shorten or pay out the winch line |
| G | Rig the nearby module or release it |
| Space / Shift | Demand a hover or use smaller inputs |
| C | Cycle through the pilot seat, overhead view, hook and external view |
| 1 / 2 / 3 | Inspect the airframe, cockpit and downward-facing sling camera |

Compare climb rate, rotor speed, power demand and line tension with different loads. The flight controls and aircraft limits are fictional.

### Tide FC 75 · Harbour

| Input | In-game action |
| --- | --- |
| W / S | Raise or lower the boom |
| A / D | Slew left or right |
| R / F | Extend or retract the inner lattice section |
| E / Q | Hoist or lower the block |
| G | Rig or release |
| Space / Shift | Hold motion or use smaller inputs |
| C | Cycle through the crane cab, overhead, hook and external view |
| 1 / 2 / 3 | Inspect the hull, crane cab and bridge |

The ship stays moored. **List** shows sideways lean, **trim** shows fore-and-aft inclination and **heave** shows vertical movement.

## Construction

Use **W / S** and **A / D** for travel and steering. Use **E / Q** for lift, **X / Z** for curl or blade pitch and **R / F** for excavator slew. On the roller use **F** for vibration and **J** for amplitude.

- **Wet clay excavation** · Lower the bucket with **Q**, adjust the stick with **U / I**, then lift and slew towards the skip.
- **Concrete delivery** · Reverse the Transit MX 8 with **S**. Extend the chute with **E** and swing it with **R / F**. **X** reverses the drum to pour, **Z** mixes and **Q** stows the chute.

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

## Access lifts

Drive with **W / S** and steer with **A / D**. Open **Aux** on touch for support and elbow controls. Position the platform at the marked fitting, hold for one second, then stow the machine.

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

[Design references and simulation limits](references.md)
