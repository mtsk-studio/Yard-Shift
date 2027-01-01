import { profiles } from './dynamics.js'
// Explain what distinguishes each rig within the practice yard.
const notes = {
  titan:
    'Watch the counterweight swing out as the rear wheels turn. The original T30 has fixed fork centres.',
  'flt-metro':
    'A short wheelbase and a wide steering arc let the rear wheel turn sharply. Check the counterweight in tight aisles.',
  'flt-vector':
    'Use the pantograph to advance the fork carriage without advancing the chassis. Retract before travelling.',
  'flt-scout':
    'The tiller steers from behind the straddle legs. Watch the small load wheels as they pass each side of the pallet.',
  'flt-atlas':
    'Twin front tyres carry a wide chassis. Allow room for the counterweight, and leave time for the slower reverse gear.',
  'flt-terra':
    'Deep tread and a higher cab change your sightline. Use the tool view to judge the approach to each pocket.',
  'flt-orion':
    'Extending the telescopic boom shifts the load forward. Watch utilisation as you reach or raise the attachment.',
  'flt-nova':
    'This stand-up truck has a short rear overhang. Use creep mode for final alignment before lifting.',
  'flt-extend':
    'The double-deep linkage travels farther than the single pantograph. Watch the extension reading before you turn.',
  'flt-axis':
    'Four-wheel stance and electric braking give a predictable stop. Try side shift to correct a small alignment error.',
  atlas:
    'The four-axle carrier stays on its jacks. Watch the winch pay out six parts of line while you lower the block.',
  summit:
    'The short two-axle chassis supports a faster-turning upper structure. Ease off early to settle the hook.',
  meridian:
    'The road cab stays fixed while the crane cab turns. Compare the motion of the boom head and the load.',
  tundra:
    'The crawler base stays planted. Extend the nested boom sections while watching radius and line clearance.',
  mantis:
    'The compact spider frame has a short working radius and fast slew. Use creep for the final approach.',
  brutus:
    'The lattice boom has a fixed length. Adjust its angle to change radius and compensate with the eight-part hoist.',
  kestrel:
    'Use the fixed-length luffing jib to change radius. The long suspension line takes time to settle.',
  spire:
    'The hammerhead jib stays level. Move its trolley to change radius independently of the hook height.',
  vertex: 'The flat-top jib carries a fast trolley and a two-part hoist. Slow down before reaching the pad.',
  portal:
    'The bridge runs on rails while the trolley runs across the span. The two axes replace slewing and luffing.',
  mixer:
    'Two axles steer. Stop with the rear facing the form. Extend the chute with E, swivel with R or F and hold X to reverse the drum. Stow with Q after the pour.',
  granite:
    'The steering axle leads a rigid chassis. Watch the rear discharge lip as the hydraulic body rises.',
  terra:
    'The cab and front chassis pivot together. Track the rear body separately as it follows through a bend.',
  quarry:
    'A heavy rigid frame and large payload extend braking distance. Settle the truck over the pad before tipping.',
  forge:
    'The bucket swings with the articulated front frame. Keep it close to the ground during the approach.',
  lynx: 'Independent drive on each side allows a tight turn. Watch the attachment sweep when pivoting in place.',
  bobtail:
    'Two tracks counter-rotate on the spot. Allow room for the lift arms and bucket as you change direction.',
  strata:
    'The upper carriage slews independently of the tracks. Adjust stick reach to change where the teeth enter the pile.',
  cobalt:
    'The wheeled base steers with its front axle. Slow the faster upper carriage as the bucket approaches the pad.',
  ridge:
    'Adjust blade pitch and height separately. Travel resistance rises as the cutting edge works the strip.',
  stride:
    'The front drum follows the articulated frame. Use creep to keep a steady pace and switch vibration off at the end.',
}
export function facts(m) {
  if (m.project)
    return (
      '<div class="machineFacts"><b>' +
      (m.project === 'wind'
        ? '132 m lattice boom · 58–72 m blades · 6 falls'
        : '86 m jib height · 62 m working radius · 4 falls') +
      '</b><div>' +
      m.note +
      '</div></div>'
    )
  const p = profiles[m.id],
    detail =
      m.rig === 'air'
        ? 'Twin turbine · 6-blade rotor · External winch'
        : m.rig === 'float'
          ? '21 m crane vessel · 8-part hoist · 12–22 m boom'
          : m.pivot
            ? p.falls + ' line parts · ' + (p.line / p.falls).toFixed(2) + ' m/s free hoist'
            : m.heel
              ? m.maxLift.toFixed(1) + ' m lift · ' + m.liftRate.toFixed(2) + ' m/s raise'
              : (m.speed * 3.6).toFixed(1) +
                ' km/h · ' +
                { skid: 'Differential drive', articulated: 'Articulated', front: 'Front steer' }[m.drive]
  return '<div class="machineFacts"><b>' + detail + '</b><div>' + (m.note || notes[m.id]) + '</div></div>'
}
