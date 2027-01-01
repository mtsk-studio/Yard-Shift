import { $, $$ } from './hud.js'
export function safety(m, show, choose) {
  const items =
    m.project === 'wind'
      ? [
          [
            'A gust moves the blade tip sideways. The root still looks aligned.',
            ['Continue the approach', 'Stop the approach and reassess the wind and clearance'],
            1,
            'The tip sweeps a much wider arc than the root. The indicator only describes the connection.',
          ],
          [
            'A worker enters the counterweight swing area.',
            ['Stop movement and have the area cleared', 'Continue while watching the hook'],
            0,
            'The counterweight sweeps behind the cab, away from the suspended blade.',
          ],
          [
            'The pitch marks match. Does the hub now support the blade?',
            [
              'Yes, the marks confirm the load has transferred',
              'No, the connection and transfer still need verification',
            ],
            1,
            'In this exercise the index shows orientation. Fastening and unloading the rig are separate steps.',
          ],
        ]
      : m.project
        ? [
            [
              'The host building has new braces. Their supports have not been verified.',
              ['Hold the climb for engineering verification', 'Raise the collar to test them'],
              0,
              'The building, braces, anchors and floors must be able to carry the loads imposed during climbing.',
            ],
            [
              'The wind exceeds the specified climbing limit.',
              ['Continue in creep mode', 'Stop the climb and follow the site plan'],
              1,
              'Creep changes the control response. It does not reduce wind loading.',
            ],
            [
              'The near end is above its seat. The other end still overlaps the next girder.',
              ['Keep the load clear and correct the alignment', 'Lower to pull the far end into place'],
              0,
              'A clear centre line does not establish clearance at both ends. Check yaw and the two end offsets.',
            ],
          ]
        : m.access
          ? [
              [
                'The approach has a concealed void beneath a cover.',
                ['Continue slowly', 'Stop and have the surface assessed'],
                1,
                'The surface must be able to support the equipment.',
              ],
              [
                'An overhead beam blocks the basket.',
                ['Stop and reassess clearance', 'Lean beyond the rails'],
                0,
                'Restricted clearance can trap a person against the controls.',
              ],
              [
                'The work point is beyond the platform.',
                ['Climb on the guardrail', 'Stop and plan a different position'],
                1,
                'Stay within the guarded work area.',
              ],
            ]
          : m.heel
            ? [
                [
                  'The pre-use check reveals a damaged fork.',
                  ['Try a lighter pallet', 'Stop, report and keep the truck out of service'],
                  1,
                  'Damage can compromise the load support.',
                ],
                [
                  'A pallet blocks your view ahead.',
                  ['Stop and establish a clear view of the travel path', 'Keep moving with the horn held'],
                  0,
                  'A horn cannot establish a clear travel path.',
                ],
                [
                  'You are about to turn in a narrow aisle.',
                  ['Watch only the fork tips', 'Slow down and check rear swing clearance'],
                  1,
                  'Rear steering swings the counterweight out.',
                ],
              ]
            : m.pivot
              ? [
                  [
                    'A person enters the landing area.',
                    ['Stop the movement and get the area cleared', 'Finish the placement quickly'],
                    0,
                    'Keep people clear of suspended loads.',
                  ],
                  [
                    'The hook is offset from the load.',
                    ['Drag it into line', 'Reposition the hook before lifting'],
                    1,
                    'Side pulling puts unexpected forces on the crane.',
                  ],
                  [
                    'The rigging weight and load chart are missing.',
                    ['Use the maximum rating', 'Stop until total weight and configuration are verified'],
                    1,
                    'Capacity depends on the setup and operating radius.',
                  ],
                ]
              : [
                  [
                    'A pedestrian enters the swing path.',
                    ['Signal and continue', 'Stop until the area is clear'],
                    1,
                    'Keep people segregated from moving plant.',
                  ],
                  [
                    'Your reversing signaller disappears from view.',
                    ['Stop until communication is restored', 'Continue slowly'],
                    0,
                    'Keep the planned reversing route clear and visible.',
                  ],
                  [
                    'The planned unloading area is on soft ground.',
                    ['Unload at a lower speed', 'Stop and have the ground assessed'],
                    1,
                    'Ground support and stability must be established first.',
                  ],
                ]
  let n = 0,
    correct = 0
  function next() {
    const [q, answers, good, reason] = items[n]
    show(
      'Safety check',
      `<h3>${q}</h3>${answers.map((a, i) => `<button class="option" data-answer="${i}">${a}</button>`).join('')}<p id="why" class="note">Choose the best response for this scenario.</p><div class="actions"><button id="next" hidden class="primary">Continue</button></div>`,
      false,
      m.name + '  /  ' + (n + 1) + ' of 3',
    )
    for (const b of $$('[data-answer]'))
      b.onclick = () => {
        const ok = +b.dataset.answer === good
        if (ok) correct++
        for (const v of $$('[data-answer]')) {
          v.disabled = true
          v.classList.toggle('active', +v.dataset.answer === good)
        }
        $('#why').textContent = (ok ? 'Correct. ' : 'Review the highlighted response. ') + reason
        $('#next').hidden = false
        $('#next').textContent = n === 2 ? correct + ' / 3 correct · Choose drill' : 'Next question'
        $('#next').onclick = () => (++n === 3 ? choose(m) : next())
      }
  }
  next()
}
export function about(show, settings) {
  show(
    'About Yard Shift',
    `<p><a target="_blank" rel="noopener" href="https://github.com/mtsk-studio/Yard-Shift">Yard Shift by MTSK Studio</a> · <a target="_blank" rel="noopener" href="https://github.com/mtsk-studio/Yard-Shift/blob/main/LICENSE">Noncommercial use with credit</a>.</p><p>TITAN T30 by MTSK Studio. Built with Three.js, Lucide, Inter Tight, Barlow Condensed and IBM Plex Mono.</p><p>Drill inspiration and safety topics</p><p><a target="_blank" rel="noopener" href="https://www.hse.gov.uk/workplacetransport/lift-trucks/lift-truck-training.htm">HSE lift-truck training</a> · <a target="_blank" rel="noopener" href="https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.178">OSHA powered industrial trucks</a> · <a target="_blank" rel="noopener" href="https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1417">OSHA crane operation</a> · <a target="_blank" rel="noopener" href="https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.1435">Tower cranes</a> · <a target="_blank" rel="noopener" href="https://www.osha.gov/green-jobs/wind-energy/crane-hoist">Wind energy lifts</a> · <a target="_blank" rel="noopener" href="https://www.hse.gov.uk/pubns/priced/hsg150.pdf">HSE construction safety</a></p><p>These exercises do not reproduce certified machines or real load charts. The practice levels use synthetic loads. Assistance, contact limits and automatic coupling simplify control.</p><div class="actions"><button id="back">Settings</button></div>`,
  )
  $('#back').onclick = settings
}
