# Yard Shift

<a href="https://github.com/mtsk-studio">
  <img src="https://raw.githubusercontent.com/mtsk-studio/mtsk-studio/main/assets/yard-shift-cover-v3.webp" width="100%" alt="10 / MTSK Studio — Yard Shift. Operate 50 machines across 1,120 drills. A TITAN T30 picks up a pallet and carries it down a warehouse aisle.">
</a>

**[▶ Play Yard Shift](https://mtsk-studio.github.io/Yard-Shift/)** · [Machine guide](docs/machines.md) · [Controls](docs/machines.md#controls) · [Usage and license](#usage)

**50 machines · 1,120 exercises** · Keyboard, touchscreen and gamepad

Choose a machine with **M** or tap its name. Select a preview to open the corresponding exercise.

## Ultra previews

Select **Settings → Graphics → Ultra** for the finest edges and shadows. **High** also smooths fine detail. **Auto** adjusts resolution as you play.

| [Apex LC 700 · Approach](https://mtsk-studio.github.io/Yard-Shift/#summit700/9) | [Apex LC 700 · Lift](https://mtsk-studio.github.io/Yard-Shift/#summit700/9) |
|:---:|:---:|
| [![Open yoke above a turbine blade on its transport saddles](docs/previews/ultra-yoke.webp)](https://mtsk-studio.github.io/Yard-Shift/#summit700/9) | [![Both pairs of pads gripping the blade as it lifts clear of the saddles](docs/previews/ultra-blade.webp)](https://mtsk-studio.github.io/Yard-Shift/#summit700/9) |
| Lower with **Q** and turn the yoke with **X / Z**. | Tap **G** to close the jaws. Lift with **E** and watch for slip. |
| **[TITAN T30 · Shared aisle](https://mtsk-studio.github.io/Yard-Shift/#titan/5)** | **[TITAN T30 · Pallet transfer](https://mtsk-studio.github.io/Yard-Shift/#titan/1)** |
| [![Crossing forklift on its side after an off-centre collision with the TITAN](docs/previews/ultra-crossing.webp)](https://mtsk-studio.github.io/Yard-Shift/#titan/5) | [![Loose cartons on the warehouse floor after a fork strike broke the restraints](docs/previews/ultra-pallet.webp)](https://mtsk-studio.github.io/Yard-Shift/#titan/1) |
| Impact speed, height and angle affect whether the crossing truck slides, rocks or rolls. | A hard strike above the skid can break the restraints. Use **Review motion** to replay the spill. |

## What changed

- **Graphics** — High and Ultra combine supersampling with hardware anti-aliasing where available. Cab displays and rear mirrors are clearer.
- **Blade handling** — With **Helper off**, the jaws can close empty. Tap **G** again to reopen. An uneven grip can slip as the blade leaves its supports.
- **Hoist lines** — Slack lines bow. Moving a lowered yoke across the blade no longer makes the winch snap the hook upward.
- **Collisions** — [Cannon-es](https://github.com/pmndrs/cannon-es) simulates the trucks, skid and individual cartons after a serious impact. The report waits for motion to settle.
- **Sound and replay** — Chassis and pallet impacts have separate sounds. Scrub through the incident to see where the trucks and cartons landed.

## Heavy lift projects

| [Apex LC 700 · Wind farm](https://mtsk-studio.github.io/Yard-Shift/#summit700/1) | [Highline TC 550 · High-rise](https://mtsk-studio.github.io/Yard-Shift/#highline/1) |
|:---:|:---:|
| [![Apex crawler crane guiding a rotor blade onto the turbine hub](docs/previews/wind-farm.webp)](https://mtsk-studio.github.io/Yard-Shift/#summit700/1) | [![Highline tower crane installing steel on a high-rise roof](docs/previews/high-rise.webp)](https://mtsk-studio.github.io/Yard-Shift/#highline/1) |
| Grip the blade with the yoke. Control swing, match the pitch marks and fasten the blade to the hub. | Raise the collar, insert a 6 m mast section and pin it. Land the girder on both supports and bolt each end. |
| [![Apex glazed cab, walkway, handrails and engine vents](docs/previews/apex-cab.webp)](https://mtsk-studio.github.io/Yard-Shift/#summit700/9) | [![Highline cab, bolted platform and lattice jib](docs/previews/highline-cab.webp)](https://mtsk-studio.github.io/Yard-Shift/#highline/10) |
| [![Apex operator view of the lifting yoke and live load monitor](docs/previews/apex-seat.webp)](https://mtsk-studio.github.io/Yard-Shift/#summit700/9) | [![Highline operator looking down through the glazed floor at a girder](docs/previews/highline-seat.webp)](https://mtsk-studio.github.io/Yard-Shift/#highline/10) |
| [Try Crosswind approach →](https://mtsk-studio.github.io/Yard-Shift/#summit700/9) | [Try Crown steel →](https://mtsk-studio.github.io/Yard-Shift/#highline/10) |

Each crane has **10 projects**. Press **0** to switch between cab detail and the operator seat. Press **9** to follow the task. Use **Pause → Final connection** to rehearse the last steps without scoring.

[Project controls and checkpoints](docs/machines.md#heavy-lift-projects)

## Across the yard

[14 lift trucks](docs/machines.md#lift-trucks) · [16 cranes](docs/machines.md#cranes) · [11 construction machines](docs/machines.md#construction) · [9 access lifts](docs/machines.md#access-lifts)

| Mountain supply base · [Kite H9](https://mtsk-studio.github.io/Yard-Shift/#skyhook) | Harbour · [Tide FC 75](https://mtsk-studio.github.io/Yard-Shift/#harbour) |
|:---:|:---:|
| [![Helicopter carrying a suspended load](docs/previews/mountain.webp)](https://mtsk-studio.github.io/Yard-Shift/#skyhook) | [![Floating crane at the container terminal](docs/previews/harbour.webp)](https://mtsk-studio.github.io/Yard-Shift/#harbour) |
| **Construction yard · [Strata EX 22](https://mtsk-studio.github.io/Yard-Shift/#strata)** | **Maintenance bay · [Mesa RT 13](https://mtsk-studio.github.io/Yard-Shift/#roughdeck)** |
| [![Tracked excavator lifting a bucket of soil](docs/previews/excavation.webp)](https://mtsk-studio.github.io/Yard-Shift/#strata) | [![Scissor lift at a maintenance building](docs/previews/platform.webp)](https://mtsk-studio.github.io/Yard-Shift/#roughdeck) |

| Exercise | What to try |
| --- | --- |
| 232 practice drills | Learn a machine, line up a pickup or practise a single movement. |
| [388 full shifts](docs/machines.md#full-shifts) | Follow the site map through gates, crossings, deliveries and parking. |
| [480 challenges](docs/machines.md#challenges) | Negotiate tight turns, control suspended loads or complete a sequence of cuts. |
| [20 heavy lift projects](docs/machines.md#heavy-lift-projects) | Build rooftop steelwork or install turbine blades. The last two projects on each crane have fixed weather. |

**Quick controls** · **H** machine controls · **4** weather · **5** Load lab · **6** Helper · **7** hide instruments and map · **V** sound

Simulation only. The fictional equipment limits cannot establish safe working loads or qualify an operator.

## Usage

- **Free for noncommercial use.** Use, modify and share original code, components, models and assets in personal, educational or community projects.
- **Credit required.** Include this credit and the [license](LICENSE) with your project, even if you use only one component.
- **No commercial use.** This includes paid apps, subscriptions, ads, paid training, client work and commercial services.

> Yard Shift by MTSK Studio — https://github.com/mtsk-studio/Yard-Shift

The original TITAN model, [Undavell](https://github.com/mtsk-studio/undavell) water optics, libraries, icons and fonts keep their [separate licenses](public/NOTICES.txt).
