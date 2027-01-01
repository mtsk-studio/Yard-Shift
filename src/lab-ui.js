import { fixed, earth, assess } from './balance.js'
const $ = (sel) => document.querySelector(sel)
const fmt = (v) => Math.round(v).toLocaleString('en-GB')
const pc = (n) => Math.round(n * 100) + '%'
const limit = (v, l, h) => Math.max(l, Math.min(h, v))
const bar = (name, value) => `<div class="fact"><span>${name}</span><strong>${value}</strong></div>`
function polygon(s) {
  const p = s.pressure
  const scale = 57 / Math.max(p.side, p.front, p.rear)
  const w = scale * p.side,
    r = scale * p.rearW,
    f = scale * p.front,
    z = scale * p.rear
  const x = limit(79 + p.x * scale, 4, 154),
    y = limit(77 + p.z * scale, 7, 147)
  return `<svg class="support" viewBox="0 0 158 157" role="img" aria-label="Support area and ground reaction point"><path d="M79 9V147 M12 77H146" stroke="#546066" stroke-dasharray="3 4"/><path d="M${79 - w} ${77 - f}h${w * 2} L${79 + r} ${77 + z}h${-r * 2}Z" stroke="#6bd5ae" fill="#5fcd9b1c" stroke-width="2"/><circle cx="${x}" cy="${y}" r="6" fill="${s.stability > 0.16 ? '#ffbc29' : '#ff7254'}" stroke="#171c1e" stroke-width="1.5"/><text x="28" y="12" text-anchor="middle" fill="#acb8bf" font-size="10">FRONT</text></svg>`
}
function trace(s) {
  const data = s.history
  if (data.length < 2) return ''
  const line = (i) =>
    data
      .map((p, n) =>
        [8 + (344 * n) / (data.length - 1), 74 - 62 * limit(i === 1 ? 1 - p[i] : p[i], 0, 1.12)].join(','),
      )
      .join(' ')
  return `<div class="trace"><div><b>Ground reaction</b> <span>Load demand</span> · last ${(data.at(-1)[0] - data[0][0]).toFixed(1)} s</div><svg viewBox="0 0 360 80"><path d="M8 12H352" stroke="#e9715a" stroke-dasharray="5 4"/><polyline points="${line(2)}" fill="none" stroke="#ffbe24" stroke-width="2"/><polyline points="${line(1)}" fill="none" stroke="#68dabb" stroke-width="2"/></svg></div>`
}
const explain = (m) =>
  !m.pivot && m.access
    ? 'Platform height, payload, reach and base support change the tipping margin.'
    : m.rig === 'air'
      ? 'The flight model reduces hover height under excessive demand. Sustained overload can separate the line.'
      : m.rig === 'tandem'
        ? 'Check each hoist against 12,000 kg. Load bias and unequal motion change how much each line carries.'
        : fixed(m)
          ? 'Anchored rig. The hoist limiter holds an excessive load at the pickup point.'
          : m.pivot
            ? 'Working capacity varies with radius. Reduced bearing moves the effective support edges inward.'
            : m.heel
              ? 'Load position, height and sudden braking can move the pallet or unload an axle.'
              : m.kind === 'mixer'
                ? 'The mix shifts as the drum reverses. Above 100%, the lab increases density at a fixed 8 m³ volume.'
                : m.kind === 'dozer'
                  ? 'A heavy cut increases resistance and loads the blade as it builds a windrow.'
                  : m.kind === 'roller'
                    ? 'Ballast and vibration change the reaction at the drum.'
                    : 'Attachment position, steering, material distribution and inertia change the balance.'
const row = (id, title, min, max, v, suffix) =>
  `<label class="slider"><span>${title}</span><output id="${id}Out">${v}${suffix}</output><input type="range" id="${id}" min="${min}" max="${max}" value="${v}" /></label>`
function figures(s) {
  return `<div class="labFacts">${polygon(s)}<div>${bar('Load demand', pc(s.usage))}${bar('Edge margin', pc(s.stability))}${bar('Contacts', s.contacts)}${bar('Peak impact', s.impactPeak.toFixed(1) + ' kJ')}</div></div>`
}
export function loadLab(s, show, start, close) {
  const m = s.m
  const base = s.lab || { percent: Math.round((100 * s.mass) / s.reference), slope: 0, bias: 0, support: 100 }
  const label =
    m.kind === 'dozer'
      ? 'Cut resistance'
      : m.kind === 'roller'
        ? 'Operating mass'
        : m.pivot
          ? 'Pick load'
          : 'Payload'
  const terrain = m.pivot
    ? fixed(m)
      ? ''
      : row('bearing', 'Effective support span', 35, 100, base.support ?? 100, '%')
    : row('slope', 'Cross slope', -42, 42, base.slope || 0, '°')
  const shift =
    (!m.pivot || m.rig === 'tandem') && !earth(m)
      ? row(
          'bias',
          m.rig === 'tandem' ? 'Load bias • hoist A / B' : 'Load bias • left / right',
          -95,
          95,
          Math.round(100 * (base.bias || 0)),
          '%',
        )
      : ''
  show(
    'Load lab',
    `<div class="labPage"><p>${explain(m)}</p>${figures(s)}<div class="labCaption">Loaded preview at this pose. The dot shows the ground reaction. Zero margin marks the tipping edge.</div>${trace(s)}
 <div class="labPresets"><button id="rated">Rated</button><button id="excess">Overload</button>${fixed(m) ? '' : '<button id="edge">Edge test</button>'}</div>
 ${row('mass', label, 5, 225, base.percent, '%')}${terrain}${shift}
 <label class="blockOption"><input type="checkbox" id="stack" ${base.obstacle ? 'checked' : ''}/> Add a test stack in the travel path</label>
 <div class="labValue" id="batch"></div><p class="note">Fictional stress test. Starting a test restarts this drill. Some travel and lifting assists are relaxed to show instability. Never apply these settings to real equipment.</p>
 <div class="actions"><button id="guided">Guided drill</button><button id="applyLab" class="primary">Start test</button></div></div>`,
    false,
    s.m.name + ' / ' + s.title,
  )
  const n = (id, d = 0) => ($(id) ? Number($(id).value) : d)
  const update = () => {
    for (const id of ['mass', 'slope', 'bias', 'bearing'])
      if ($('#' + id)) $('#' + id + 'Out').value = n('#' + id) + (id === 'slope' ? '°' : '%')
    const val = n('#mass')
    const ghost = {
      ...s,
      lab: true,
      loaded: true,
      fill: 1,
      mass: Math.round((val * s.reference) / 100),
      bias: n('#bias') / 100,
      slope: (n('#slope') * Math.PI) / 180,
      support: n('#bearing', 100) / 100,
      tipAngle: 0,
    }
    if (m.pivot) {
      ghost.hook = { ...s.hook, y: Math.max(s.hook.y, 2.1 + s.deck) }
      ghost.tension = ((ghost.mass + 0.004 * m.capacity + 32) * 9.81) / (1000 * s.profile.falls)
    }
    if (m.kind === 'dozer') ghost.displaced = 1
    assess(ghost, 0)
    $('.labFacts').outerHTML = figures(ghost)
    $('#batch').innerHTML =
      `<strong class="${val > 100 ? 'danger' : ''}">${fmt((val * s.reference) / 100)} kg${m.kind === 'mixer' ? ' · ' + Math.min(8, (val * s.reference) / 240000).toFixed(2) + ' m³' : ''}</strong><span>Reference ${fmt(s.reference)} kg${m.pivot ? ' at pickup' : ''}</span>`
  }
  const set = (mass, slope, bias, bearing = 100) => {
    for (const [id, v] of Object.entries({ mass, slope, bias, bearing }))
      if ($('#' + id)) $('#' + id).value = v
    update()
  }
  $('#rated').onclick = () => set(100, 0, 0)
  $('#excess').onclick = () => set(155, 0, 0)
  if ($('#edge'))
    $('#edge').onclick = () =>
      set(
        m.pivot ? 130 : m.heel ? 115 : 140,
        m.pivot ? 0 : m.heel ? 15 : earth(m) ? 42 : 29,
        m.heel ? 26 : m.kind === 'mixer' ? -82 : 82,
        44,
      )
  for (const input of document.querySelectorAll('.slider input')) input.oninput = update
  update()
  $('#applyLab').onclick = () =>
    start(s.m, s.level, {
      percent: n('#mass'),
      slope: n('#slope'),
      bias: n('#bias') / 100,
      support: n('#bearing', 100),
      obstacle: $('#stack').checked,
    })
  $('#guided').onclick = () => start(s.m, s.level, null, true)
  if (!s.done) $('.close').onclick = close
}
export function report(s, show, start, lab, choose) {
  const e = s.event
  show(
    e ? e.title : 'Test complete',
    `<p>${e ? e.reason : 'The test reached the final step.'}</p>${figures(s)}${trace(s)}
 <div class="labPage">${bar('Lowest margin', pc(1 - s.maxRisk))}${bar('Peak demand', pc(s.peakUsage))}${bar('Test load', fmt(s.mass) + ' kg')}${s.chassisEnergy ? bar('Chassis impact estimate', s.chassisEnergy.toFixed(2) + ' kJ') : ''}${bar('Peak travel', (s.peakSpeed * 3.6).toFixed(1) + ' km/h')}${s.strike ? bar('Last contact', s.strike.name) + (s.strike.component ? bar('Component', s.strike.component) : '') + bar('Impact energy', s.strike.energy.toFixed(2) + ' kJ') : ''}</div>
 <div class="actions">${s.motion?.length ? '<button id="review">Review motion</button>' : ''}<button id="revise">Load lab</button><button id="retry" class="primary">Repeat test</button></div>
 <div class="actions"><button id="normal">Guided drill</button><button id="otherDrill">All drills</button></div>`,
    false,
    s.m.name + ' / ' + (e ? 'Incident review' : 'Test review'),
  )
  $('#retry').onclick = () => start(s.m, s.level, s.lab)
  $('#revise').onclick = lab
  $('#normal').onclick = () => start(s.m, s.level, null, true)
  $('#otherDrill').onclick = () => choose(s.m)
}
export function status(s) {
  const risk = s.stability < 0.16 || s.usage > 1
  $('#lab').classList.toggle('limit', risk)
  $('#lab').classList.toggle('testing', !!s.lab)
  const label = s.project?.practice ? 'Practice' : s.lab ? 'Test' : 'Load lab'
  if ($('#lab b').textContent !== label) $('#lab b').textContent = label
  if ($('#reserve').textContent !== pc(s.stability)) $('#reserve').textContent = pc(s.stability)
  $('#lab').title =
    'Load lab (5) · ' + pc(s.usage) + ' demand · ' + pc(s.stability) + ' remaining support margin'
  if (s.event) return s.event.title + ' · Controls stopped'
  if (s.stability < 0.05) return 'Stability limit · ' + s.edge + ' edge'
  if (
    s.msg &&
    (s.helper || /kJ|impact|strike|damage|relief|overload|contact|locked|obstruction|park/i.test(s.msg))
  )
    return s.msg
  if (s.usage > 1) return 'Overload · ' + pc(s.usage) + ' demand'
  if (s.stability < 0.16) return 'Low stability · ' + pc(s.stability) + ' margin'
  return ''
}
