# Yard Shift machine guide

[Back to Yard Shift](../README.md) · [Lift trucks](#lift-trucks) · [Cranes](#cranes) · [Heavy lift projects](#heavy-lift-projects) · [Construction](#construction) · [Access lifts](#access-lifts)

All figures describe the simulation. Never use them to select equipment, plan a lift or set real operating limits.

## Rack practice

Under **Practice**, 13 lift trucks offer two rack exercises. The low-lift pallet truck cannot reach these shelves.

| Exercise | What to do |
| --- | --- |
| [08 · Right-angle putaway](https://mtsk-studio.github.io/Yard-Shift/#titan/26) | Carry low, turn right and square up to the single bay. Stop before raising the load to clear the 0.96 m shelf. |
| [09 · Reverse out and slot](https://mtsk-studio.github.io/Yard-Shift/#titan/27) | Check behind, reverse at least 2.4 m and turn left. Centre the load beside the occupied bay on the 1.21 m shelf. |

Set the pallet down level, reverse until both forks are clear, then lower them. **Helper** blocks lifting against a beam. With it off, sustained pressure can damage a rack or bring it down.

## Full shifts

Choose one of the 48 machines with **Full shifts** and pick a job. The 388 shifts sit alongside 258 practice drills. Open the site map for an overview. Amber marks the current target. The line between targets is a guide, so you can swing wide, reverse and reposition.

| Job | How to finish |
| --- | --- |
| Pallets and bulk freight | Collect the load, take the chassis through the numbered gates and deliver at B. At STOP, hold still. At HORN, stop and press **B**. Stow the attachment, stop in P and set the brake with **K** or **Aux → Park**. |
| Concrete | Reverse through the gates. Centre the truck on the yellow line and aim the chute into the form. Pour, stow and pull forward to P. |
| Cranes and sling loads | Carry the hook over each numbered circle at or above the indicated height. At HOLD, steady the load. Lower onto B and release. For tandem lifts, level the two hoists with **U / I**. |
| Excavation | Cut the marked pocket, swing over the skip, empty the bucket and reset it for the next cut. In sand, follow both marked paths from far to near. Aim with **R / F**, set the stick with **U / I**, then [lower and curl](#bucket-control). The two sand shifts require 60% of a bucket per section. |
| Roadworks | Finish the highlighted strip. Stop, raise the blade or turn off vibration, then return to A for the next pass. |
| Access platforms | Centre the chassis on A. Hold the platform at each active fitting for one second. Stow before changing bases and after the last fitting. |

Switch Helper off to keep the objectives while removing guided restrictions. The site map and physical markers stay available.

## Challenges

The 48 machines with **Challenges** each have ten assignments. The 480 jobs share layouts by machine family. Loads, reach and controls depend on the machine. All times, speeds and tolerances below are game objectives.

| Machine | What to practise |
| --- | --- |
| Lift trucks, loaders, tippers and mixers | Enter marked speed zones at 4.3 km/h or below and keep rolling. Stop on the scale, sound the horn at crossings and park after unloading. |
| Cranes | Control radius or trolley travel. Meet the height at each ring, steady the load twice and place it on the destination. Level tandem hoists, allow for deck motion afloat or manage sling lag in flight. |
| Excavators | Follow two marked paths, each with four or five sections. The job sets a target between 55% and 66% of a bucket per section. Partial deliveries add up. |
| Dozers and rollers | Work four to seven strips in order. Approach each pass with the blade raised or vibration off. |
| Access lifts | Reach five to seven inspection points. Hold within the target for 1.4 or 1.8 seconds and stow between bases. |

### Bucket control

1. Set **Tip** near 40% with **X / Z**. Aim with **R / F**. Press **I** to extend the stick forward and **U** to pull it back. **Extend** and **Pull in** are on the main touch panel. On a gamepad, use D-pad up and down.
2. Lower with **Q** until the teeth meet the bank. Hold **Q + Z** to curl through it or draw the stick in with **U**. On touch, use **Lower** and **Curl**. Lowering alone leaves the bucket empty.
3. Raise with **E** to about 68% arm travel. Centre the stick and slew to the skip. Watch the bucket tip and the material inside.
4. Let rotation settle. Use **X** to tip. A partial tip can leave a smaller load. Material outside the skip earns no credit. Open the gauges to compare cut, carried, spilled and delivered volumes.

For real equipment, consult the relevant guidance on [excavator movement and visibility](https://www.hse.gov.uk/construction/safetytopics/excavators.htm), [forklift load handling](https://www.osha.gov/etools/powered-industrial-trucks/operating-forklift/load-handling) and [crane operation](https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1417).

## Controls

Press **V** or tap the speaker to mute or restore sound. Use **Settings → Sound level** to set the level. Machine sounds follow movement and load. Impacts and falling debris use the contact material and speed. After an incident, the camera stays on the machine as it settles. The report opens after the pause.

| Action | Input |
| --- | --- |
| Choose equipment and a drill | **M** or tap the machine name |
| Show the selected machine’s controls | **H** or **Pause → Controls** |
| Graphics quality | **Settings → Graphics** offers Auto, Ultra, High and Low. Ultra uses more GPU memory. |
| Toggle Helper | **6** or the **Helper** button |
| Change load and support settings | **5** or **Load lab** |
| Show live instruments | **T** or tap the gauges |
| Cycle cameras · inspect the frame, cab or tool | **C** · **1**, **2**, **3** |
| Orbit and zoom | Drag, then scroll or pinch |
| Cycle daylight, dusk, rain, wind and wind with rain | **4** or the weather button, except in fixed conditions |
| Hide or restore the drill, site map and instruments | **7** or the eye button |
| Precision control · brake · parking brake | **Shift** · **Space** · **K** when stopped |
| Horn · work lights · sound | **B** · **N** · **V** |
| Extra touch controls | **Aux** opens the second control bank |
| Analogue touch stick or gamepad | Enable in **Settings** |

**Helper on** gives prompts and limits some movements. **Helper off** allows mistakes such as shallow pickups and releasing a suspended load. Mechanical stops, hydraulic relief and serious incident stops still apply.

**Load lab** restarts the drill with the chosen mass, balance or support settings. Watch wheel lift, support margin, load demand and line tension. **Review motion** lets you scrub through a recorded run, including the movement of both trucks and any loose cartons after a collision.

## Lift trucks

Drive and steer with **W / S** and **A / D**. Lift or lower with **E / Q**, tilt with **X / Z** and adjust reach with **R / F**. Where fitted, **U / I** shifts the carriage and **Y / O** changes fork spacing.

In [Shared aisle](https://mtsk-studio.github.io/Yard-Shift/#titan/5), stop at the signal and wait for the other forklift to clear. With Helper off, a collision can push or overturn the other truck. In [Pallet transfer](https://mtsk-studio.github.io/Yard-Shift/#titan/1), the height of a fork strike affects whether the skid moves or the cartons break free.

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

### Heavy lift projects

| [Apex LC 700 · The final blade](https://mtsk-studio.github.io/Yard-Shift/#summit700/1) | [Highline TC 550 · First rooftop girder](https://mtsk-studio.github.io/Yard-Shift/#highline/1) |
|:---:|:---:|
| [![Lifting yoke positioned around the turbine blade](previews/blade-yoke.webp)](https://mtsk-studio.github.io/Yard-Shift/#summit700/1) | [![Hydraulic climbing frame and section-feed rails on the tied mast](previews/climbing-frame.webp)](https://mtsk-studio.github.io/Yard-Shift/#highline/1) |

Both cranes have ten projects. In **Pause**, choose **From pickup** or **Final connection** for an unscored rehearsal. Project 9 fixes the wind conditions and project 10 adds rain.

| In the simulator | Keyboard input |
| --- | --- |
| Slew, hoist and turn the load | **A / D** to slew, **E / Q** to raise or lower, **X / Z** to yaw |
| Fine control | Hold **Shift** for creep or **Space** to brake and damp swing |
| Rig and release | **G** operates the yoke or slings. After fastening, lower with **Q** until the line is slack, then release with **G**. |
| Inspect | **1** carrier or climbing frame, **2** boom head or trolley, **3** blade flange or girder seat |
| Cab and work cameras | **0** switches between the exterior and seat. **9** returns to the work view. |
| Transit | **8** toggles 4× time during clear vertical hoists. |

On a touchscreen, tap the highlighted action for a short movement or hold it for a continuous one. The cab display shows load demand, radius and hook height.

**Apex pickup** · Lower with **Q**. Turn the yoke with **X / Z** to line up both pairs of pads. Tap **G** or **Rig** to close. Lift with **E**. With Helper off, the jaws can close empty or grip unevenly. Tap **G** to reopen empty jaws. Holding **G** while carrying an unsecured blade can release it.

**Apex LC 700** · Use **W / S** to change the boom angle. **R / F** rolls the blade around its long axis to match the orange pitch marks. Engage the guides with **J**, feed the studs with **R** and tighten each group with **J**. Try [Crosswind approach](https://mtsk-studio.github.io/Yard-Shift/#summit700/9).

**Highline TC 550** · Raise the collar with **E**, feed the section with **R** and seat it with **Q**. Pin the sides with **A** and **D**, retract the rails with **F** and confirm with **J**. Move the trolley with **R / F**. At the roof, engage the guides with **J**, seat the girder with **Q** and bolt both ends with **A** and **D**. Try [Crown steel](https://mtsk-studio.github.io/Yard-Shift/#highline/10).

### Yard and building cranes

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

**Mountain routes** · Start with [Ridge approach](https://mtsk-studio.github.io/Yard-Shift/#skyhook/12) for a 98 m flight with three gates. [Mountain relay](https://mtsk-studio.github.io/Yard-Shift/#skyhook/21) runs 470 m through eight gates. The gate heights apply to the hook. Use the cockpit display to track the next gate and the map to plan turns.

**Landing at B** · Press **3** to look down the sling. Let the swing settle, align both runners with the yellow rails and lower with **Q**. Check both ends before pressing **G**. With **Helper off**, a crossmember can catch a rail while the rest of the load tips off.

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

- **Wet clay excavation** · Use **Q + Z** to lower and curl through the bank. Clay releases later in the tip than dry sand.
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
