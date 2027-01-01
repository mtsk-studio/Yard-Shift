import { clips } from './audio-clips.js'
import { soundContact } from './contact-sound.js'
import { machineSound } from './machine-sound.js'
import { playImpact } from './impacts.js'

const { max, min, abs, hypot } = Math
const clamp = (x, lo, hi) => max(lo, min(hi, x))
const loopSource = { passing: 'idle', mix: 'wet', road: 'grit' }
const steer = (p, x, t, decay = 0.048) => {
  p.setTargetAtTime(x, t, decay)
}

// One AudioContext for the lifetime of the page. Decode once, after the
// first gesture. The portable build supplies exactly the same bytes.
export class FX {
  init() {
    if (this.a) {
      if (this.a.state === 'suspended' || this.a.state === 'interrupted') this.a.resume().catch(() => {})
      return
    }
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Context) return
    const a = (this.a = new Context())
    if (a.state === 'suspended') a.resume().catch(() => {})
    const gain = (level) => {
      const g = a.createGain()
      g.gain.value = level
      return g
    }
    this.active = new Map()
    this.shots = new Set()
    this.motion = {}
    this.mixer = gain(0)
    this.machinery = gain(1)
    this.struts = gain(1)
    this.cab = a.createBiquadFilter()
    this.openFrequency = min(a.sampleRate * 0.46, 17500)
    this.cab.frequency.value = this.openFrequency
    this.cab.Q.value = -2
    this.machinery.connect(this.cab)
    this.struts.connect(this.cab)
    // Only the impacts feed the two short, damped warehouse reflections.
    this.room = gain(0)
    const damp = a.createBiquadFilter()
    damp.frequency.value = 3250
    this.struts.connect(damp).connect(this.room)
    for (const seconds of [0.049, 0.103]) {
      const tap = a.createDelay(0.14)
      tap.delayTime.value = seconds
      this.room
        .connect(tap)
        .connect(gain(seconds < 0.06 ? 1 : 0.54))
        .connect(this.cab)
    }
    const comp = a.createDynamicsCompressor()
    comp.threshold.value = -9
    comp.knee.value = 6
    comp.ratio.value = 9
    comp.attack.value = 0.002
    comp.release.value = 0.16
    // The compressor has finite attack. Protect the very first few samples
    // when a chassis, stock and rack all hit on the same physics step.
    const guard = a.createWaveShaper()
    guard.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.96 * Math.tanh(1.04 * (i / 512 - 1)))
    this.cab.connect(comp).connect(guard).connect(this.mixer).connect(a.destination)
    const noise = (this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate))
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1
    this.wind = a.createBufferSource()
    this.wind.buffer = noise
    this.wind.loop = true
    this.wind.start()
    this.ready = this.loadBank().catch(() => {
      this.fallback = true
    })
  }
  async loadBank() {
    const response = await fetch(globalThis.YARDSHIFT_AUDIO || './audio/yard.mp3')
    if (!response.ok) throw Error('Sound bank unavailable')
    const audio = await this.a.decodeAudioData(await response.arrayBuffer())
    const end = Math.max(...Object.values(clips).map(([at, len]) => at + len))
    if (audio.duration < end || audio.duration > end + 0.25) throw Error('Invalid sound bank')
    this.bank = audio
  }
  volume(value) {
    if (value === this.level) return
    this.level = Number.isFinite(value) ? clamp(value, 0, 1) : 0.82
    if (this.a && this.enabled) steer(this.mixer.gain, this.level, this.a.currentTime, 0.012)
  }
  gate(on) {
    if (this.enabled === on) return
    this.enabled = on
    steer(this.mixer.gain, on ? (this.level ?? 0.82) : 0, this.a.currentTime, 0.007)
    if (!on) {
      this.resetVoices()
      this.motion = {}
    }
  }
  // Leave the final hook release or set-down audible as a successful
  // drill opens its report. Pause, mute and starting another run cut it.
  finish() {
    if (!this.a || !this.enabled) return
    this.stopMachines()
    this.motion = {}
  }
  stopMachines() {
    const t = this.a.currentTime
    for (const v of this.active.values()) {
      steer(v.gain.gain, 0, t, 0.006)
      if (v.noise) this.wind.disconnect(v.node)
      else v.node.stop(t + 0.033)
      if (v.chop) v.chop.stop(t + 0.033)
    }
    this.active.clear()
    this.nextUpdate = 0
  }
  resetVoices() {
    this.stopMachines()
    const t = this.a.currentTime
    if (this.synthetic) {
      this.synthetic.disconnect()
      this.synthetic = null
    }
    for (const source of this.shots) source.stop(t + 0.028)
    this.shots.clear()
  }
  // Only instantiate layers used by this machine. Signals ramp in the audio
  // clock even if a frame stalls. No per-frame audio buffer allocations.
  voice(key, level, create, noise = false) {
    let v = this.active.get(key)
    if (v || !(level > 0.0001)) return v
    const a = this.a,
      node = create(),
      gain = a.createGain()
    gain.gain.value = 0
    node.connect(gain)
    v = { node, gain, noise }
    gain.connect(this.machinery)
    if (noise) this.wind.connect(node)
    else node.start()
    this.active.set(key, v)
    return v
  }
  mix(v, param, f, level, time = 0.043) {
    if (!v) return
    const t = this.a.currentTime
    if (abs(f - (v.f || 0)) > 0.0001) {
      steer(param, f, t, time)
      v.f = f
    }
    if (v.level !== level) {
      steer(v.gain.gain, level, t, time)
      v.level = level
    }
  }
  tone(key, hz, level) {
    const v = this.voice(key, level, () => {
      const o = this.a.createOscillator()
      o.type = ['horn', 'second', 'combustion', 'motor', 'mixer'].includes(key) ? 'triangle' : 'sine'
      o.frequency.value = hz
      return o
    })
    if (v)
      this.mix(
        v,
        v.node.frequency,
        hz,
        level,
        ['reverse', 'platform', 'horn', 'second'].includes(key) ? 0.009 : 0.037,
      )
  }
  noiseBand(key, hz, level) {
    const v = this.voice(
      'noise:' + key,
      level,
      () => {
        const f = this.a.createBiquadFilter()
        f.type = ['rotor', 'rolling', 'weather', 'ballast'].includes(key) ? 'lowpass' : 'bandpass'
        f.frequency.value = hz
        f.Q.value = f.type === 'lowpass' ? -2 : 0.85
        return f
      },
      true,
    )
    if (v) this.mix(v, v.node.frequency, hz, level)
  }
  modulateRotor(hz, depth) {
    const v = this.active.get('noise:rotor')
    if (!v) return
    if (!v.chop) {
      v.chop = this.a.createOscillator()
      v.chop.frequency.value = hz
      v.depth = this.a.createGain()
      v.depth.gain.value = 0
      v.chop.connect(v.depth).connect(v.gain.gain)
      v.chop.start()
    }
    steer(v.chop.frequency, hz, this.a.currentTime)
    steer(v.depth.gain, depth, this.a.currentTime)
  }
  loop(key, speed, level, pan = 0) {
    if (!this.bank) return
    const [at, len] = clips[loopSource[key] || key]
    const id = 'loop:' + key
    let v = this.active.get(id)
    if (!v) {
      if (!(level > 0.0001)) return
      const a = this.a,
        node = a.createBufferSource(),
        gain = a.createGain()
      node.buffer = this.bank
      node.loop = true
      node.loopStart = at
      node.loopEnd = at + len
      node.playbackRate.value = speed
      gain.gain.value = 0
      node.connect(gain)
      v = { node, gain }
      if (key === 'passing' && a.createStereoPanner) {
        v.pan = a.createStereoPanner()
        gain.connect(v.pan).connect(this.machinery)
      } else gain.connect(this.machinery)
      node.start(a.currentTime, at + Math.random() * len * 0.85)
      this.active.set(id, v)
    }
    this.mix(v, v.node.playbackRate, speed, level, 0.069)
    if (v.pan) steer(v.pan.pan, pan, this.a.currentTime)
  }
  rattle(key, position, step, clip, gain, speed) {
    if (!Number.isFinite(position)) return
    const tick = (this.motion['step' + key] ??= { at: position, ready: 0 })
    const now = this.a.currentTime
    if (abs(position - tick.at) >= step && tick.ready <= now) {
      tick.at = position
      tick.ready = now + 0.085
      this.shot(clip, gain, speed * (0.93 + Math.random() * 0.14), now, Math.random() * 0.36 - 0.18, 0, 0.122)
    }
  }
  shot(name, level, speed, t, pan = 0, offset = 0, span = Infinity) {
    if (!this.bank || !(level > 0.0003) || this.shots.size >= 26) return
    const [at, len] = clips[name],
      a = this.a
    const duration = min(span, len - offset)
    if (duration <= 0) return
    const source = a.createBufferSource(),
      g = a.createGain()
    const rate = clamp(speed, 0.42, 2.2)
    source.buffer = this.bank
    source.playbackRate.value = rate
    const end = t + duration / rate
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level, t + 0.002)
    g.gain.setValueAtTime(level, end - min(0.076, (end - t) * 0.44))
    g.gain.linearRampToValueAtTime(0, end)
    source.connect(g)
    if (abs(pan) > 0.02 && a.createStereoPanner) {
      const stereo = a.createStereoPanner()
      stereo.pan.value = clamp(pan, -0.84, 0.84)
      g.connect(stereo).connect(this.struts)
    } else g.connect(this.struts)
    this.shots.add(source)
    source.onended = () => this.shots.delete(source)
    source.start(t, at + offset)
    source.stop(end)
  }
  set(on, s, keys, view, reviewRate = 0) {
    if (!this.a) return
    const t = this.a.currentTime
    if (!s || !on || this.level === 0) {
      this.gate(false)
      if (this.session !== s) this.session = null
      if (s) this.cursor = s.time
      return
    }
    const replay = reviewRate > 0
    if (this.session !== s || this.replay !== replay) {
      this.resetVoices()
      this.session = s
      this.motion = {}
      this.replay = replay
      this.cursor = s.time - (replay ? 0.05 : 0.2)
    }
    this.gate(true)
    if (s.time < this.cursor) this.cursor = s.time
    const inside =
      view?.mode === 1 || view?.mode === (s.project ? 8 : 5) || (s.m.rig === 'float' && view?.mode === 6)
    const indoor = s.place === 'warehouse' && abs(s.z) < 24
    if (this.inside !== inside || this.indoor !== indoor) {
      this.inside = inside
      this.indoor = indoor
      steer(this.cab.frequency, inside ? 2300 : this.openFrequency, t, 0.08)
      steer(this.room.gain, indoor ? 0.185 : 0.024, t, 0.11)
    }
    const log = s.cues
    if (log?.length && s.time > this.cursor) {
      const first = max(this.cursor, s.time - 0.55)
      let i = log.length
      while (i && log[i - 1].time > first) i--
      let j = i
      while (j < log.length && log[j].time <= s.time) {
        const hit = log[j++]
        if (!this.bank) {
          if (!this.synthetic) {
            this.synthetic = this.a.createGain()
            this.synthetic.gain.value = 0.32
            this.synthetic.connect(this.struts)
          }
          playImpact(this.a, this.synthetic, this.noise, hit)
          continue
        }
        const { x, z } = hit
        const camera = view?.camera
        let pan = 0,
          dist = 0
        if (camera && Number.isFinite(x) && Number.isFinite(z)) {
          const dx = x - camera.position.x,
            dz = z - camera.position.z
          dist = hypot(dx, dz)
          const right = camera.matrixWorld.elements
          pan = (dx * right[0] + dz * right[2]) / max(4, dist)
        }
        const when = t + min(0.086, (hit.time - log[i].time) / (reviewRate || 1))
        soundContact(this, hit, when, pan, 0.97 / (1 + 0.008 * dist), replay ? reviewRate ** 0.28 : 1)
      }
    }
    this.cursor = s.time
    if (replay || this.nextUpdate > t) return
    this.nextUpdate = t + 0.022
    machineSound(this, s, keys)
  }
}
