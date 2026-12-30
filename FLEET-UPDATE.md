# Yardshift 0.8.0  ·  Fleet update

Open **Yardshift-0.8.0.html** in a WebGL 2 browser. Press **M** or tap the machine name for the fleet. Press **6** for Helper, **H** for the selected machine’s controls and **T** for live instruments. Use **Aux** for the second set of touch controls. Choose **Review motion** after an incident to examine the sequence.

## What changed in the pallet response

The previous response could rotate the load back toward the driver after a square frontal push. The rotation sign was wrong, and the old trigger did not adequately distinguish a shove near the floor from a strike above the centre of mass.

The new response measures closing speed at the contact, shares an impulse between machine and pallet, and applies floor friction. A low push can slide the skid. A one-sided push can turn it. To overturn the load from an impact, the rotational energy must carry its centre of mass over the supporting edge. A short lift can still drop the pallet off the tips. During transport, braking, turning, tilt, wetness and load bias change how the load slips on the steel.

In the recorded TITAN comparison, Helper was off and forward input was held for three simulated seconds. Only the initial height changed. The measurements refer to the bottom centre of the pallet. Zero degrees means upright.

| Initial fork height | Forward travel | Rotation away | Result |
| --- | ---: | ---: | --- |
| 0.30 m | 2.80 m | 0° | Sliding under continued thrust |
| 1.00 m | 0.82 m | 90° | At rest on its side |

The six images in **Yardshift-0.8.0-Pallet-contact.jpg** are frames from those runs. The source archive includes the trace and the replay script. These results describe one simulated floor, approach and load. They do not establish a real threshold.

## Lift trucks

All 14 trucks have separate profiles for rolling resistance, blade friction, lift response under load and tilt flow. Each was checked for a low push, a shallow pickup and a push followed by lifting with both forks fully engaged. The warehouse now has additional overhead services, ventilation and inspection details. The outdoor yard and dispatch area have further lane and structure details.

| Machine | What to inspect or try in the simulator |
| --- | --- |
| TITAN T30 | Rear camera bar, guard fittings and lamps. Compare the two contact heights above, then review a raised turn. |
| Metro E16 | Moulded guard cover and work light. Compare braking with the pallet low and raised. |
| Vector R20 | Follow the moving hose feed and runners as the carriage reaches out and returns. |
| Scout S14 | Tiller grips, low runners and switch panel. Compare the slower lift response with a lightly loaded truck. |
| Atlas H70 | Cab frame, service fittings and lighting. Compare the velocity loss when it contacts a heavier load. |
| Terra RT40 | Roof protection and auxiliary work lamps. Compare rolling resistance and sliding in the wet outdoor yard. |
| Orion TH60 | Graduated telescope, coupler lines and connectors. Inspect the lowered carriage and compare reach with lift. |
| Nova CB18 | Entry rail and fixings. Turn with the load at different heights and inspect wheel lift. |
| Extend DR15 | Paired travelling feeds and runner details. Watch how extending moves the load centre forward. |
| Axis E25 | Deeper overhead cover and warning lamp. Compare tilt and braking on a supported pickup. |
| Relay P20 | Low fork channels, tandem rollers, moving links, tiller and drive cover. Raise the pallet just clear of the floor. |
| Loft OP12 | Guarded rising operator station, cab shield, protected controls and travelling feeds. Check the station view while lifting. |
| Compass M40 | Steerable wheel pods, side platforms and guard. Hold J for lateral travel and watch the wheels turn. |
| Pivot A20 | Hinged front module, steering rams, footplates and guard. Watch the mast swing relative to the operator. |

## Cranes

Twelve land-based cranes have individual drive inertia, brake, wind and line-loss parameters. Contact and suspended load motion depend on the working position. The exercises include coil saddles, bundled pipe, pump assemblies and a shared girder. Crane carriers remain stationed for lifting. The two air and sea rigs from the previous release are included in the regression checks.

| Machine | What to inspect or try in the simulator |
| --- | --- |
| Atlas AT 60 | Follow the extension lines, warning strips and head weight. Compare a supported lift with the jacks moving. |
| Summit RT 38 | Boom lamp, extension clips and coil carrier. Observe the deceleration of a loaded sweep. |
| Meridian TC 30 | Carrier and boom markings, sleeve plumbing and head fittings. Compare the crane brake at different radii. |
| Tundra CT 50 | Tracked carrier, head and extension lamp. Take up the slack on a coil load before slewing. |
| Mantis SP 8 | Compact telescope service line and head hardware. Compare support span and reach. |
| Brutus LC 85 | Lattice fittings and top warning lamps. Observe the higher inertia of the lattice upperworks. |
| Kestrel LT 18 | Luffing jib hardware and tip lights. Compare the hook path at two luff angles. |
| Spire HT 12 | Trolley drive, tower-head wind instrument and mast light. Move a pipe bundle along the jib. |
| Vertex FT 10 | Flat-top wind instrument and trolley drive. Compare trolley braking and sway. |
| Portal G 24 | Bolted rail seats, end warnings and traverse motor. Move the bridge and trolley separately. |
| Span OH 20 | End carriages, runway wheels, service walkways, glazing and winding drum. Compare bridge and trolley motions. |
| Union 2 × 12 | Paired overhead lifts and shared girder. Adjust the second hoist trim and observe the two suspension points. |

## Construction

The 11 construction profiles distinguish resistance, material motion, discharge and rolling losses as applicable. Rapid changes of motion can displace a loose load. The aggregate heaps and individual falling pieces are visual approximations. The outdoor scenes include layered trees, cut ground, scattered stone and neighbouring construction bays.

| Machine | What to inspect or try in the simulator |
| --- | --- |
| Granite 18 | Body lip, gate handles and rear markings. Compare smooth and abrupt stops with aggregate. |
| Terra AD 32 | Articulation, reinforced gate, bed side pipes and ladder. Watch the body track behind the cab. |
| Quarry R 65 | Braced haul body and larger gate hardware. Compare discharge and resistance with the smaller tippers. |
| Forge WL 5 | Wear strips, hinge fittings and loader arms. Compare load retention as the bucket rolls forward. |
| Lynx S 90 | Compact bucket edge and lift linkage. Compare a tight turn with the bucket low and raised. |
| Bobtail CT 14 | Wider tool, tracked drive and bucket hardware. Compare resistance to skidding against the wheeled Lynx. |
| Strata EX 22 | Dipper hoses, clamps and wear edges. Compare gentle and abrupt swing with a filled bucket. |
| Cobalt WX 15 | Narrower attachment, stick plumbing and wheeled base. Compare reach, bucket curl and load shift. |
| Ridge D 8 | Grade poles and blade references. Observe cutting resistance during a pass. |
| Stride V 12 | Drum spray bar, nozzles and hoses. F toggles vibration and J changes amplitude. Gamepad X and Y operate the same functions. |
| Transit MX 8 | Drum rings, wash tanks, rails and discharge panel. Extend and swing the chute, then reverse the drum and watch the flow build. |

## Access lifts

The nine access rigs use rebuilt geometry for the frame, working mechanism, platform, controls and supports. The basket position and the collision probes use the same joint calculation. Hydraulic response changes with load and extension. On equipped machines, the supports move out before the pads descend. The inspection sites have external conduit, roof services, extraction fans and different maintenance fittings. The work light follows the platform and the overhead view stays above a raised basket.

| Machine | What to inspect or try in the simulator |
| --- | --- |
| Elevate S8 | Four scissor stages, slotted deck, sliding extension and folding pothole bars. Compare deck extension with vertical travel. |
| Mesa RT 13 | Five scissor stages, off-road chassis, boarding steps and four jacks. Use G to set the legs. |
| Lance T18 | Three nested sections, hose retainers, lift cylinder and levelling knuckle. Compare rotation with reach in and out. |
| Arc AB 15 | Lower parallel arms and raised elbow yoke separate the folded sections. U and I move the upper arm independently. |
| Line TM 20 | Three-axle chassis, road cab, door hardware, instrument panel, support legs and platform. A low boom meets the cab clearance stop. |
| Silk SP 14 | Travelling track shoes, folding arm, independent elbow and wide stabilisers. Inspect the pad motion before lifting. |
| Pin V7 | Push handle, compact base and five nested mast rails with chains and rollers. Push in the stowed position and set the legs. |
| Rise MV 9 | Powered base and six guided mast stages. Inspect the station and the descending rails. |
| Hitch TL 12 | Drawbar, coupling, jockey wheel, battery chests and four jacks. The game covers local positioning only. |

## Limits

This is a fictional practice simulator. The contact solver uses simplified shapes, skids, friction, support edges and constrained motion. It does not model individual cartons sliding off their straps, frame crushing, every hose and joint as a collidable object, or every possible combination of self-contact. The comparison tests and visual checks sample specific poses. They cannot guarantee zero clipping. Manufacturer charts, site rules and qualified practical training take precedence. Do not reproduce the incident examples with real machinery.
