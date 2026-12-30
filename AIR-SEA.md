# Yardshift 0.10.0  ·  Air and sea

Open **Yardshift-0.10.0.html**, press **M** or tap the machine name and choose **Cranes**. Select **Kite H9** or **Tide FC 75**. The buttons for **Helper**, **Load lab** and **Daylight** are in the top bar. Press **H** for the current machine’s controls. Press **T** or tap the lower gauges for live readings.

**Simulation only.** This is a fictional practice exercise. The controls and numbers below cannot be used for real flight, rigging, loading or marine work.

## Kite H9  ·  Mountain supply base

The aircraft has a long load line under its high central frame. Select the first transfer to start hovering above the lifting skid. The two other drills use an offset destination and a heavier module. A circle on the map shows the main rotor’s sweep. The smaller dot shows the hook.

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

For an in-game comparison, use **5** to set a lighter load and repeat with a heavier load. Use the same input in both runs. Watch the climb rate, power demand, rotor speed, swing angle and line tension. The flight controller requests a velocity from the cyclic and vertical channels. The airframe banks and pitches, so motion continues briefly after an input ends. A heavy load can reduce the available climb response. In free mode a rotor strike, a dropped module or a sustained overload can end the exercise.

The controller stabilises hover even with Helper off. Flight is limited to the supply base. There is no startup checklist, full collective and pedal simulation, landing sequence, autorotation, damage model or cross-country flight. The wind, rotor governor, thrust and ground-effect terms are approximations.

## Tide FC 75  ·  East quay

Tide is a moored, single-boom crane vessel. Look along the deck from the bridge to see the rotating crane house, A-frame and hoist machinery. The working cab turns with the crane. The bridge stays with the hull. The two smaller floating berths are the pickup and landing surfaces.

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

Watch **List** for sideways inclination, **Trim** for fore-and-aft inclination, and **Heave** for vertical movement. Try the same lift in daylight and rain using **4**. The water and vessel respond to the weather selection. In free mode lowering beyond the berths can put the module in the water. In guided operation the winch compensates for the hull rising as the load settles onto the berth.

The vessel is fixed at its mooring. Its supporting forces use estimated waterplane area and metacentric heights. It does not simulate navigation, pumps, individual ballast tanks, mooring failure or capsize dynamics. The landing berths have fixed heights. Hydrodynamic and atmospheric responses are illustrative.

## Measured examples

These are recorded game values, never operating recommendations. The automated comparisons held the command sequences constant with Helper off.

| Test | Lighter module | Heavier module |
| --- | --- | --- |
| Kite, altitude after a two-second climb and lateral command | 1,620 kg · 18.87 m | 7,380 kg · 16.08 m |
| Tide, list after slewing and settling | 4,737 kg · 1.57° | 21,580 kg · 5.12° |

For the complete test definitions, see **tests/air-sea.test.js** in the source archive. The vessel and aircraft layouts are original designs. Design references and modelling limits are collected in **RESEARCH.md**.
