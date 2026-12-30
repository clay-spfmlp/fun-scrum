// Lightweight Web Audio synth helpers — no audio assets needed, everything is generated.
// A single shared AudioContext is created lazily on first use (browsers require a user
// gesture, which the Spin button click satisfies).
//
// Sampled meme clips go through playSample(). Both paths respect the mute flag and
// register themselves for teardown, so dismissing the overlay silences everything.

import { later, onStop } from './runtime'

let audioCtx = null
let masterBus = null
let muted = false

// Every currently-playing source, so teardown can stop mid-clip.
const activeSources = new Set()
const activeSamples = new Set()

export function setMuted(value) {
  muted = value
  if (muted) stopSounds()
}

export function isMuted() {
  return muted
}

// Stop everything audible right now. Registered as a stopAll() handler below.
export function stopSounds() {
  activeSources.forEach((source) => {
    try {
      source.stop()
    } catch {
      // already stopped — Web Audio throws if stop() is called twice
    }
  })
  activeSources.clear()

  activeSamples.forEach((audio) => {
    audio.pause()
    audio.src = ''
  })
  activeSamples.clear()
}

onStop(stopSounds)

// Tracks a scheduled oscillator/buffer source so stopSounds() can cut it short.
function track(source) {
  activeSources.add(source)
  source.addEventListener('ended', () => activeSources.delete(source))
}

function getContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

// A compressor + master gain so we can push individual sounds louder for a
// bigger, punchier feel without the mix clipping when several tones overlap.
function getMasterBus() {
  const ctx = getContext()
  if (!masterBus) {
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -18
    compressor.ratio.value = 8
    const masterGain = ctx.createGain()
    masterGain.gain.value = 1.6
    compressor.connect(masterGain)
    masterGain.connect(ctx.destination)
    masterBus = compressor
  }
  return masterBus
}

function playTone({ frequency = 440, duration = 0.15, startTime = 0, type = 'sine', gain = 0.2 }) {
  if (muted) return
  const ctx = getContext()
  const osc = ctx.createOscillator()
  const gainNode = ctx.createGain()
  osc.type = type
  osc.frequency.value = frequency
  const now = ctx.currentTime + startTime
  gainNode.gain.setValueAtTime(0, now)
  gainNode.gain.linearRampToValueAtTime(gain, now + 0.01)
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration)
  osc.connect(gainNode)
  gainNode.connect(getMasterBus())
  osc.start(now)
  osc.stop(now + duration + 0.02)
  track(osc)
}

function playSweep({ startFrequency = 200, endFrequency = 800, duration = 0.4, startTime = 0, type = 'sine', gain = 0.2 }) {
  if (muted) return
  const ctx = getContext()
  const osc = ctx.createOscillator()
  const gainNode = ctx.createGain()
  osc.type = type
  const now = ctx.currentTime + startTime
  osc.frequency.setValueAtTime(startFrequency, now)
  osc.frequency.exponentialRampToValueAtTime(Math.max(endFrequency, 1), now + duration)
  gainNode.gain.setValueAtTime(0, now)
  gainNode.gain.linearRampToValueAtTime(gain, now + 0.02)
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration)
  osc.connect(gainNode)
  gainNode.connect(getMasterBus())
  osc.start(now)
  osc.stop(now + duration + 0.02)
  track(osc)
}

function playNoiseBurst({ duration = 0.2, startTime = 0, gain = 0.2, filterFrequency = 1000 }) {
  if (muted) return
  const ctx = getContext()
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1

  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = filterFrequency
  const gainNode = ctx.createGain()
  const now = ctx.currentTime + startTime
  gainNode.gain.setValueAtTime(gain, now)
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration)

  noise.connect(filter)
  filter.connect(gainNode)
  gainNode.connect(getMasterBus())
  noise.start(now)
  noise.stop(now + duration)
  track(noise)
}

// Named, composed sounds used by the celebration registry.

export function playChime(notes = [523.25, 659.25, 783.99], noteDuration = 0.18) {
  notes.forEach((freq, i) =>
    playTone({ frequency: freq, duration: noteDuration, startTime: i * noteDuration * 0.85, type: 'triangle', gain: 0.4 }),
  )
}

export function playFanfare() {
  const notes = [523.25, 523.25, 523.25, 659.25, 783.99]
  notes.forEach((freq, i) => playTone({ frequency: freq, duration: 0.22, startTime: i * 0.15, type: 'square', gain: 0.35 }))
}

// Hits crescendo in gain and brighten in tone across the build, rather than staying
// flat, so the anticipation actually ramps toward the payoff.
export function playDrumroll(duration = 1) {
  const hits = Math.floor(duration / 0.07)
  for (let i = 0; i < hits; i++) {
    const progress = i / Math.max(1, hits - 1)
    playNoiseBurst({
      duration: 0.05,
      startTime: i * 0.07,
      gain: 0.14 + progress * 0.28,
      filterFrequency: 180 + progress * 70,
    })
  }
}

export function playRisingSweep() {
  playSweep({ startFrequency: 150, endFrequency: 1200, duration: 0.6, type: 'sawtooth', gain: 0.3 })
}

export function playZap() {
  playSweep({ startFrequency: 900, endFrequency: 80, duration: 0.25, type: 'square', gain: 0.35 })
}

export function playPop() {
  playTone({ frequency: 300, duration: 0.08, type: 'sine', gain: 0.45 })
  playSweep({ startFrequency: 600, endFrequency: 1200, duration: 0.12, startTime: 0.02, gain: 0.35 })
}

// A sustained blast from two slightly detuned sawtooths (the "double reed" beat of a
// real air horn) plus a thin hiss of air noise underneath.
function playHornBlast({ startTime = 0, duration = 0.45, frequency = 233, gain = 0.42 }) {
  if (muted) return
  const ctx = getContext()
  const now = ctx.currentTime + startTime
  ;[0, 6].forEach((detune) => {
    const osc = ctx.createOscillator()
    const gainNode = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.value = frequency
    osc.detune.value = detune
    gainNode.gain.setValueAtTime(0, now)
    gainNode.gain.linearRampToValueAtTime(gain, now + 0.03)
    gainNode.gain.setValueAtTime(gain, Math.max(now + 0.03, now + duration - 0.06))
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration)
    osc.connect(gainNode)
    gainNode.connect(getMasterBus())
    osc.start(now)
    osc.stop(now + duration + 0.02)
    track(osc)
  })
  playNoiseBurst({ duration, startTime, gain: gain * 0.2, filterFrequency: 3200 })
}

// Classic hype-meme triple honk — "WONG WONG WONG" — rather than one thin beep.
export function playAirhorn() {
  playHornBlast({ startTime: 0, duration: 0.5 })
  playHornBlast({ startTime: 0.4, duration: 0.4 })
  playHornBlast({ startTime: 0.72, duration: 0.42 })
}

export function playArpeggio(notes = [261.63, 329.63, 392.0, 523.25]) {
  notes.forEach((freq, i) => playTone({ frequency: freq, duration: 0.15, startTime: i * 0.09, type: 'triangle', gain: 0.38 }))
}

// 8-bit coin/power-up style blips.
export function playCoin() {
  playTone({ frequency: 988, duration: 0.09, type: 'square', gain: 0.4 })
  playTone({ frequency: 1319, duration: 0.16, startTime: 0.09, type: 'square', gain: 0.4 })
}

export function playPowerUp() {
  const notes = [392, 523.25, 659.25, 784, 987.77]
  notes.forEach((freq, i) => playTone({ frequency: freq, duration: 0.09, startTime: i * 0.06, type: 'square', gain: 0.35 }))
}

// Low descending rumble — Thanos-snap / bass-drop feel.
export function playRumble(duration = 0.9) {
  playSweep({ startFrequency: 140, endFrequency: 30, duration, type: 'sawtooth', gain: 0.4 })
  playNoiseBurst({ duration, gain: 0.22, filterFrequency: 90 })
}

// Alternating two-tone klaxon.
export function playSiren(duration = 1) {
  const cycles = Math.floor(duration / 0.4)
  for (let i = 0; i < cycles; i++) {
    playSweep({ startFrequency: 500, endFrequency: 900, duration: 0.2, startTime: i * 0.4, type: 'square', gain: 0.35 })
    playSweep({ startFrequency: 900, endFrequency: 500, duration: 0.2, startTime: i * 0.4 + 0.2, type: 'square', gain: 0.35 })
  }
}

// Rapid high-pitched clicks — keyboard clatter / typewriter.
export function playTypewriter(duration = 0.8) {
  const hits = Math.floor(duration / 0.05)
  for (let i = 0; i < hits; i++) {
    playNoiseBurst({ duration: 0.02, startTime: i * 0.05, gain: 0.22, filterFrequency: 4200 })
  }
}

export function playBeepBoop() {
  playTone({ frequency: 660, duration: 0.12, type: 'square', gain: 0.35 })
  playTone({ frequency: 440, duration: 0.14, startTime: 0.15, type: 'square', gain: 0.35 })
}

// Plays a real audio file (e.g. a sampled clip) instead of a synthesized tone.
//
// NOTE the unit: maxDuration is in MILLISECONDS, unlike every synth helper in this file
// (playRumble, playRiser, playSiren, …) which all take seconds. Passing seconds here
// pauses the clip a millisecond or two after it starts, so it looks like the file is
// silent or missing. registry.test.js guards against that.
//
// fromEnd (seconds) seeks to (duration - fromEnd) once metadata loads — plays just the tail of a clip.
export function playSample(url, { volume = 1, maxDuration, fromEnd } = {}) {
  if (muted) return
  const audio = new Audio(url)
  audio.volume = volume
  activeSamples.add(audio)
  audio.addEventListener('ended', () => activeSamples.delete(audio))

  if (fromEnd) {
    audio.addEventListener('loadedmetadata', () => {
      // Guard against teardown landing between construction and metadata arriving.
      if (!activeSamples.has(audio)) return
      audio.currentTime = Math.max(0, audio.duration - fromEnd)
      audio.play().catch(() => {})
    })
  } else {
    audio.play().catch(() => {})
  }

  if (maxDuration) {
    later(() => {
      audio.pause()
      activeSamples.delete(audio)
    }, maxDuration)
  }
  return audio
}

// Tetris-style line-clear ascending run.
export function playLineClear() {
  const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5]
  notes.forEach((freq, i) => playTone({ frequency: freq, duration: 0.06, startTime: i * 0.045, type: 'square', gain: 0.35 }))
}

// Cash-register "cha-ching" — Stonks.
export function playChaChing() {
  playTone({ frequency: 1567.98, duration: 0.08, type: 'square', gain: 0.35 })
  playTone({ frequency: 2093.0, duration: 0.22, startTime: 0.08, type: 'square', gain: 0.4 })
  playNoiseBurst({ duration: 0.15, startTime: 0.08, gain: 0.15, filterFrequency: 5000 })
}

// Descending "sad trombone" — three short honks then a long pitch-bent-down "waaah".
export function playSadTrombone() {
  const notes = [329.63, 311.13, 293.66]
  notes.forEach((freq, i) => playTone({ frequency: freq, duration: 0.28, startTime: i * 0.3, type: 'sawtooth', gain: 0.35 }))
  playSweep({ startFrequency: 277.18, endFrequency: 210, duration: 0.9, startTime: 0.9, type: 'sawtooth', gain: 0.38 })
}

// A low, vibrato-wobbled drone — the idle hum a lightsaber sits underneath a clash.
export function playLightsaberHum(duration = 1) {
  if (muted) return
  const ctx = getContext()
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  const gainNode = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.value = 90
  lfo.frequency.value = 6
  lfoGain.gain.value = 6
  lfo.connect(lfoGain)
  lfoGain.connect(osc.frequency)
  gainNode.gain.setValueAtTime(0, now)
  gainNode.gain.linearRampToValueAtTime(0.2, now + 0.06)
  gainNode.gain.setValueAtTime(0.2, Math.max(now + 0.06, now + duration - 0.2))
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration)
  osc.connect(gainNode)
  gainNode.connect(getMasterBus())
  lfo.start(now)
  osc.start(now)
  osc.stop(now + duration + 0.02)
  lfo.stop(now + duration + 0.02)
  track(osc)
  track(lfo)
}

// A sharp metallic clash — bright filtered noise plus a couple of ringing high
// tones — for the instant two blades meet.
export function playLightsaberClash() {
  playNoiseBurst({ duration: 0.12, gain: 0.35, filterFrequency: 4200 })
  playTone({ frequency: 2200, duration: 0.18, type: 'sawtooth', gain: 0.22 })
  playTone({ frequency: 1400, duration: 0.22, startTime: 0.02, type: 'sawtooth', gain: 0.18 })
}

// A rising sweep into a bright bell hit — the "ta-da" moment of a spotlight landing.
export function playSpotlightSwell() {
  playSweep({ startFrequency: 300, endFrequency: 1000, duration: 0.35, type: 'sine', gain: 0.28 })
  playTone({ frequency: 1567.98, duration: 0.5, startTime: 0.32, type: 'sine', gain: 0.3 })
  playTone({ frequency: 2093.0, duration: 0.5, startTime: 0.34, type: 'sine', gain: 0.22 })
}

// One Pac-Man style "wa-ka": a square blip down then back up. Chomping is the registry
// repeating this, not a loop in here.
export function playChomp() {
  playSweep({ startFrequency: 520, endFrequency: 280, duration: 0.07, type: 'square', gain: 0.3 })
  playSweep({ startFrequency: 280, endFrequency: 520, duration: 0.07, startTime: 0.08, type: 'square', gain: 0.3 })
}

// A deliberately sour low cluster — a minor second stacked under a tritone. The
// "something just broke" chord.
export function playErrorChord() {
  ;[196.0, 207.65, 277.18].forEach((frequency) =>
    playTone({ frequency, duration: 0.55, type: 'sawtooth', gain: 0.22 }),
  )
}

// Filtered noise rushing past, with a pitch sweep riding under it — portals, teleports,
// anything that moves fast enough to displace air.
export function playWhoosh(duration = 0.5) {
  playNoiseBurst({ duration, gain: 0.28, filterFrequency: 700 })
  playSweep({ startFrequency: 180, endFrequency: 1400, duration, type: 'sine', gain: 0.12 })
}

// One beep of a countdown. The last one is higher and longer, the way arcade timers
// signal that you're out of time.
export function playCountdownBlip({ last = false } = {}) {
  playTone({ frequency: last ? 880 : 440, duration: last ? 0.3 : 0.12, type: 'square', gain: 0.3 })
}

// Rising tension. Pairs with anything that ends in an impact — pass it the same duration
// as the visual build so they land together.
export function playRiser(duration = 1.2) {
  playSweep({ startFrequency: 110, endFrequency: 1800, duration, type: 'sawtooth', gain: 0.18 })
  playNoiseBurst({ duration, gain: 0.12, filterFrequency: 2400 })
}

// A low kick — goes under dropImpact and shockwave-style beats to give them weight.
export function playThump() {
  playSweep({ startFrequency: 160, endFrequency: 40, duration: 0.3, type: 'sine', gain: 0.5 })
  playNoiseBurst({ duration: 0.09, gain: 0.2, filterFrequency: 120 })
}
