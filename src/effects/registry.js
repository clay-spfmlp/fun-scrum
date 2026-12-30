import {
  confettiBurst,
  fireworksBurst,
  particleBurst,
  emojiRain,
  matrixRain,
  tetrisClear,
  flyImageAcross,
  popImage,
  dropImpact,
  ringBurst,
  screenShake,
  flash,
  ringPulse,
  sweep,
  textPop,
  spotlightZoom,
  typeText,
  pixelSprite,
  progressBar,
  starfield,
  vignette,
  marquee,
  trail,
  equalizer,
  eatPath,
  creditsRoll,
  CODE_SYMBOLS,
  SPRITES,
} from './primitives'
import {
  playChime,
  playFanfare,
  playDrumroll,
  playRisingSweep,
  playZap,
  playPop,
  playAirhorn,
  playArpeggio,
  playCoin,
  playPowerUp,
  playRumble,
  playSiren,
  playTypewriter,
  playBeepBoop,
  playSample,
  playLineClear,
  playChaChing,
  playSadTrombone,
  playSpotlightSwell,
  playErrorChord,
  playWhoosh,
  playThump,
  playChomp,
  playRiser,
  playCountdownBlip,
} from './sound'
import { later, repeat, cancel, preloadImage, preloadAudio } from './runtime'

const PALETTES = [
  ['#ff6b6b', '#ffd166', '#06d6a0', '#118ab2', '#8338ec'],
  ['#ff9f1c', '#ffbf69', '#ffffff', '#2ec4b6', '#011627'],
  ['#f72585', '#b5179e', '#7209b7', '#560bad', '#480ca8'],
  ['#00f5d4', '#00bbf9', '#9b5de5', '#f15bb5', '#fee440'],
]

function randomPalette() {
  return PALETTES[Math.floor(Math.random() * PALETTES.length)]
}

function randomColor(palette) {
  return palette[Math.floor(Math.random() * palette.length)]
}

// Character names for the end-credits roll. Shuffled per spin so the same person gets a
// different absurd billing every time.
const CREDIT_ROLES = [
  'THE ONE WITH THE BLOCKERS',
  'SCRUM MASTER OF DISGUISE',
  'THE MERGE CONFLICT',
  'PURVEYOR OF "QUICK QUESTION"',
  'THE ONE STILL ON MUTE',
  'LORD OF THE BACKLOG',
  'KEEPER OF THE FLAKY TEST',
  'DEPLOYER OF FRIDAYS',
  'THE YAK SHAVER',
  'SENIOR VIBE ARCHITECT',
  'DEFENDER OF THE LEGACY CODE',
  'THE TABS-VS-SPACES HOLDOUT',
  'PROFESSIONAL RUBBER DUCK',
  'STILL SHARING THEIR SCREEN',
  'CHIEF OF "WORKS ON MY MACHINE"',
  'THE SPRINT GOAL SKEPTIC',
  'HERO OF THE HOTFIX',
  'THE REFACTOR ENTHUSIAST',
]

// Four, not six. The cast is the joke, so it has to be readable — and fewer blocks means a
// shorter roll, which at the same duration puts each name on screen noticeably longer.
// A bigger team gets an "and the rest" card instead of a roll nobody can follow.
const MAX_CAST = 4

// The below-the-line crew that makes end credits feel like end credits. A random few appear
// per spin rather than all of them: the roll stays a readable length, and you get different
// jokes each time instead of the same wall of text.
const CREW_CREDITS = [
  { role: 'Executive Producer', name: 'THE PRODUCT OWNER' },
  { role: 'Cinematography by', name: 'ONE UNWASHED WEBCAM' },
  { role: 'Edited by', name: 'RUTHLESS SCOPE CUTS' },
  { role: 'Casting by', name: 'A SPINNING WHEEL' },
  { role: 'Original Score by', name: 'THE WEB AUDIO API' },
  { role: 'Visual Effects by', name: 'ONE VERY LARGE REGISTRY' },
  { role: 'Stunt Coordinator', name: 'WHOEVER DEPLOYED ON FRIDAY' },
  { role: 'Catering', name: 'COLD COFFEE' },
  { role: 'Best Boy', name: 'THE RUBBER DUCK' },
  { role: 'Gaffer', name: 'WHOEVER FIXED THE PROJECTOR' },
  { role: 'Filmed on location at', name: 'A CONFERENCE ROOM' },
  { role: 'Special Thanks', name: 'ANYONE WHO KEPT IT UNDER 15 MINUTES' },
]

const CLOSING_CARDS = [
  'No blockers were harmed in the making of this sprint.',
  'Any resemblance to actual blockers is entirely intentional.',
  'Filmed in front of a live studio audience.',
  'No animals were harmed. The backlog was not so lucky.',
]

function pickSome(pool, count) {
  return [...pool].sort(() => Math.random() - 0.5).slice(0, count)
}

function buildCast(names, winner) {
  const others = (names ?? []).map((entry) => entry.name).filter((name) => name && name !== winner)
  const roles = pickSome(CREDIT_ROLES, CREDIT_ROLES.length)

  const cast = pickSome(others, MAX_CAST).map((name, i) => ({ role: name, name: roles[i % roles.length] }))
  if (others.length > MAX_CAST) cast.push({ role: 'and', name: 'THE REST OF THE TEAM' })
  return cast
}

// A growing set of distinct celebrations, each composed from the small set of shared
// visual/sound primitives above. Part of the fun of this app is not knowing which
// one you'll get — includes general party effects, pop-culture riffs, and coding/dev jokes.
export const CELEBRATIONS = [
  {
    id: 'confetti-cannon',
    name: 'Confetti Cannon',
    tier: 'common',
    category: 'party',
    run() {
      confettiBurst({ colors: randomPalette() })
      playFanfare()
    },
  },
  {
    id: 'firework-shower',
    name: 'Grand Finale',
    tier: 'legendary',
    category: 'party',
    duration: 6400,
    assets: ['/images/confetti-cannon.png', '/sounds/fireworks-finale.mp3'],
    run(container) {
      // The party category's crown. This was a two-line burst inherited from before tiers
      // existed, which made it the thinnest of the ten Legendaries — it now escalates for
      // the full five seconds. The id is deliberately unchanged: the board keys collection
      // state off it, so renaming the id would orphan everyone's progress.
      vignette(container, { duration: 5400, opacity: 0.8 })
      playSample('/sounds/fireworks-finale.mp3', { maxDuration: 5600 })
      playDrumroll(1.2)

      later(() => {
        trail(container, {
          src: '/images/confetti-cannon.png',
          size: 120,
          duration: 1600,
          top: '58%',
          colors: ['#ff6b6b', '#ffd166'],
        })
      }, 900)

      ;[1300, 2000, 2700, 3400, 4100].forEach((at) =>
        later(() => fireworksBurst({ colors: randomPalette() }), at),
      )

      later(() => {
        confettiBurst({ colors: randomPalette(), particleCount: 340, spread: 170 })
        emojiRain(container, { emojis: ['🎆', '🎇', '✨'], count: 45 })
      }, 2600)

      later(() => {
        textPop(container, { text: 'GRAND FINALE', color: '#ffd166', duration: 2400 })
        playFanfare()
        playAirhorn()
      }, 4000)
    },
  },
  {
    id: 'disco-flash',
    name: 'Disco Flash',
    tier: 'uncommon',
    category: 'lights',
    run(container) {
      const palette = randomPalette()
      let i = 0
      // 340ms ≈ 2.9 flashes/sec, just under the WCAG 2.3.1 ceiling. Any faster and
      // runtime's flash limiter would silently drop most of them anyway.
      const id = repeat(() => {
        flash(container, { color: randomColor(palette), duration: 180 })
        i += 1
        if (i > 7) cancel(id)
      }, 340)
      playPop()
    },
  },
  {
    id: 'emoji-rain',
    name: 'Emoji Rain',
    tier: 'uncommon',
    category: 'party',
    duration: 3300,
    assets: ['/sounds/nerd-emoji-sound.mp3'],
    run(container) {
      // emojiRain's own particles fall for up to 3.4s, so the sample and the declared
      // duration now cover the whole shower rather than cutting it off at the tier nominal.
      emojiRain(container, { count: 55 })
      playSample('/sounds/nerd-emoji-sound.mp3', { maxDuration: 3000 })
    },
  },
  {
    id: 'rainbow-pulse',
    name: 'Rainbow Pulse',
    tier: 'epic',
    category: 'party',
    duration: 4300,
    assets: ['/images/rainbow.webp'],
    run(container) {
      // Was five staggered rings and a chime, which was thin for an Epic. The gif is bright
      // colour on a black field with no alpha channel, so `screen` blending drops the black
      // out and leaves the rainbow floating on the stage instead of boxed in a rectangle.
      vignette(container, { duration: 4200, opacity: 0.78 })
      popImage(container, { src: '/images/rainbow.webp', width: 520, top: '44%', duration: 4000, blend: 'screen' })
      playRisingSweep()

      const palette = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93']
      palette.forEach((color, i) => later(() => ringPulse(container, { color, rings: 1 }), 500 + i * 130))

      later(() => {
        emojiRain(container, { emojis: ['🌈', '✨', '💖'], count: 40 })
        playChime([523.25, 659.25, 783.99, 1046.5])
      }, 1400)

      later(() => {
        screenShake(container, { duration: 400 })
        confettiBurst({ colors: palette, particleCount: 300, spread: 170 })
        textPop(container, { text: 'DOUBLE RAINBOW', color: '#ffffff', duration: 2100 })
        playFanfare()
      }, 2200)
    },
  },
  {
    id: 'spotlight-zoom',
    name: 'Spotlight Zoom',
    tier: 'uncommon',
    category: 'lights',
    run(container) {
      spotlightZoom(container)
      later(() => textPop(container, { text: 'SPOTLIGHT!', color: '#ffd166' }), 480)
      playSpotlightSwell()
    },
  },
  {
    id: 'party-popper',
    name: 'Party Popper',
    tier: 'common',
    category: 'party',
    run(container) {
      confettiBurst({ colors: randomPalette(), particleCount: 110, spread: 110 })
      particleBurst(container, { count: 26 })
      playPop()
    },
  },
  {
    id: 'star-burst',
    name: 'Star Burst',
    tier: 'common',
    category: 'party',
    run(container) {
      particleBurst(container, { emojis: ['⭐', '✨', '🌟'], count: 42 })
      playArpeggio()
    },
  },
  {
    id: 'drumroll-reveal',
    name: 'Drumroll Reveal',
    tier: 'rare',
    category: 'party',
    duration: 3400,
    assets: ['/sounds/drum-roll.mp3'],
    run(container) {
      // The real drumroll is 4.2s, so it's cut at the payoff rather than left to run on
      // underneath the fanfare. The shake lasts the whole roll, which gives the build
      // somewhere to go — the synth version only had 700ms of it.
      playSample('/sounds/drum-roll.mp3', { maxDuration: 1500 })
      screenShake(container, { duration: 1400 })

      later(() => {
        flash(container, { color: '#ffffff', duration: 180 })
        ringPulse(container, { color: '#ffd166', rings: 2 })
        confettiBurst({ colors: randomPalette(), particleCount: 260, spread: 150 })
        textPop(container, { text: 'TA-DA!', color: '#ffd166', duration: 1800 })
        playFanfare()
      }, 1400)
    },
  },
  {
    id: 'balloon-rise',
    name: 'Balloon Rise',
    tier: 'uncommon',
    category: 'party',
    run(container) {
      particleBurst(container, {
        emojis: ['🎈'],
        count: 40,
        bias: 'up',
        size: 72,
        minDistance: 325,
        maxDistance: 800,
        spreadAngle: 3.25,
      })
      playChime([392.0, 523.25, 659.25])
    },
  },
  {
    id: 'everybody-dance-now',
    name: 'Everybody Dance Now',
    tier: 'rare',
    category: 'party',
    duration: 4100,
    assets: ['/images/everyone-dance-now.webp', '/sounds/everybody-dance.mp3'],
    run(container) {
      // Replaces Streamer Storm, which was one confetti burst and a chime. The clip runs
      // 14.9s so it's cut to 3.7s, and the gif is only 198x332 — displayed near native size
      // rather than upscaled into mush, and left looping because the point is he keeps going.
      playSample('/sounds/everybody-dance.mp3', { maxDuration: 3700 })
      popImage(container, { src: '/images/everyone-dance-now.webp', width: 300, top: '42%', duration: 3900 })
      confettiBurst({ colors: randomPalette(), particleCount: 280, spread: 165 })
      equalizer(container, { bars: 22, duration: 3700 })

      later(() => emojiRain(container, { emojis: ['🕺', '💃', '🎉'], count: 40 }), 500)

      later(() => {
        confettiBurst({ colors: randomPalette(), particleCount: 240, spread: 170 })
        textPop(container, { text: 'EVERYBODY DANCE NOW', color: '#f72585', duration: 2300 })
      }, 1500)

      // The extra half-second goes to a third burst rather than just holding longer, so the
      // energy doesn't sag at the end.
      later(() => confettiBurst({ colors: randomPalette(), particleCount: 220, spread: 175 }), 2600)
    },
  },
  {
    id: 'camera-flash',
    name: 'Camera Flash',
    tier: 'common',
    category: 'lights',
    run(container) {
      flash(container, { color: '#ffffff', duration: 160 })
      later(() => flash(container, { color: '#ffffff', duration: 160 }), 200)
      later(() => flash(container, { color: '#ffffff', duration: 160 }), 400)
      playPop()
    },
  },
  {
    id: 'matrix-rain',
    name: 'Matrix Rain',
    tier: 'rare',
    category: 'lights',
    duration: 4000,
    assets: ['/sounds/matrix-ringtone.mp3'],
    run(container) {
      flash(container, { color: 'rgba(0, 12, 6, 0.88)', duration: 400 })
      matrixRain(container, { columns: 38 })
      playSample('/sounds/matrix-ringtone.mp3', { maxDuration: 4000 })
    },
  },
  {
    id: 'glitch-out',
    name: 'Glitch Out',
    tier: 'uncommon',
    category: 'lights',
    run(container) {
      screenShake(container, { duration: 300 })
      flash(container, { color: '#39ff14', duration: 180 })
      playZap()
    },
  },
  {
    id: 'shockwave',
    name: 'Shockwave',
    tier: 'epic',
    category: 'lights',
    run(container) {
      ringPulse(container, { color: '#ffffff', rings: 2 })
      screenShake(container, { duration: 250 })
      playDrumroll(0.3)
    },
  },
  {
    id: 'applause',
    name: 'Applause',
    tier: 'common',
    category: 'music',
    duration: 2600,
    assets: ['/sounds/applause.mp3'],
    run(container) {
      particleBurst(container, { emojis: ['👏'], count: 20, bias: 'up', minDistance: 160, maxDistance: 420 })
      later(() => particleBurst(container, { emojis: ['👏'], count: 20, bias: 'up', minDistance: 200, maxDistance: 480 }), 260)
      later(() => particleBurst(container, { emojis: ['👏'], count: 16, bias: 'up', minDistance: 220, maxDistance: 520 }), 520)
      playSample('/sounds/applause.mp3', { maxDuration: 2600 })
    },
  },
  {
    id: 'airhorn-hype',
    name: 'Airhorn Hype',
    tier: 'common',
    category: 'music',
    run(container) {
      screenShake(container, { duration: 300 })
      flash(container, { color: '#ffd166', duration: 180 })
      later(() => flash(container, { color: '#ffd166', duration: 180 }), 400)
      later(() => flash(container, { color: '#ffd166', duration: 180 }), 720)
      confettiBurst({ colors: randomPalette(), particleCount: 160 })
      later(() => confettiBurst({ colors: randomPalette(), particleCount: 100 }), 400)
      playAirhorn()
    },
  },
  {
    id: 'bounce-tada',
    name: 'Bounce Tada',
    tier: 'uncommon',
    category: 'party',
    run(container) {
      textPop(container, { text: 'TA-DA!', color: '#f72585' })
      confettiBurst({ colors: randomPalette(), particleCount: 110, spread: 100 })
      playChime()
    },
  },

  // Pop culture

  {
    id: 'power-up',
    name: 'Power Up!',
    tier: 'uncommon',
    category: 'gaming',
    run(container) {
      particleBurst(container, { emojis: ['⚡', '⭐', '💪'], count: 30, bias: 'up' })
      textPop(container, { text: 'POWER UP!', color: '#ffd166' })
      playPowerUp()
    },
  },
  {
    id: 'super-effective',
    name: 'Super Effective!',
    tier: 'uncommon',
    category: 'gaming',
    run(container) {
      flash(container, { color: '#ff6b6b', duration: 220 })
      textPop(container, { text: 'SUPER EFFECTIVE!', color: '#ffffff' })
      playZap()
    },
  },
  {
    id: 'back-to-the-future',
    name: '88 Miles Per Hour',
    tier: 'legendary',
    category: 'screen',
    duration: 6000,
    assets: ['/images/back-to-the-future.webp', '/images/bttf-flame.webp', '/sounds/1-1985-back-to-the-future.mp3'],
    run(container) {
      // Replaces The Snap, which was four lines of content against a 5s Legendary budget.
      // The theme underscores the whole run while synth accents carry the beats one sample
      // can't cover — swap playThump for time-jump-boom.mp3 and playZap for flux-capacitor.mp3
      // when those land, and the choreography won't need to change.
      vignette(container, { duration: 5600, opacity: 0.85 })
      popImage(container, { src: '/images/back-to-the-future.webp', width: 620, top: '42%', duration: 5000 })
      playSample('/sounds/1-1985-back-to-the-future.mp3', { maxDuration: 4300 })
      playRiser(2.6)

      // Hitting 88 is the beat everything else lands on, so the payoff hangs off the bar's
      // own completion rather than a hardcoded offset.
      progressBar(container, {
        label: '88 MPH',
        duration: 2700,
        color: '#ffca3a',
        top: '80%',
        onComplete: () => {
          flash(container, { color: '#ffffff', duration: 200 })
          screenShake(container, { duration: 600 })
          starfield(container, { count: 90, duration: 1400, color: '#ffca3a' })
          textPop(container, { text: '88 MPH', color: '#ffca3a', duration: 1300 })
          playThump()
        },
      })

      // Flux-capacitor crackles, spaced off the gif's own busy frames.
      later(() => {
        screenShake(container, { duration: 200 })
        playZap()
      }, 600)

      later(() => {
        screenShake(container, { duration: 240 })
        playZap()
      }, 2200)

      later(() => {
        // Sized up because the source is a square frame that's 87% transparent — the flame
        // itself only occupies the middle, so a 72px box would render it tiny.
        trail(container, {
          src: '/images/bttf-flame.webp',
          size: 180,
          duration: 1500,
          top: '62%',
          colors: ['#ff6b6b', '#ffca3a'],
        })
        particleBurst(container, { emojis: ['🔥', '⚡'], count: 20, size: 40 })
        ringPulse(container, { color: '#ffca3a', rings: 2 })
      }, 3500)

      later(() => {
        textPop(container, { text: 'GREAT SCOTT!', color: '#ffffff', duration: 1900 })
      }, 4100)
    },
  },
  {
    id: 'legendary-drop',
    name: 'Legendary Drop',
    tier: 'rare',
    category: 'gaming',
    run(container) {
      ringPulse(container, { color: '#ffd166', rings: 4 })
      textPop(container, { text: 'LEGENDARY!', color: '#ffd166' })
      playFanfare()
    },
  },
  {
    id: 'boss-battle',
    name: 'Boss Battle',
    tier: 'epic',
    category: 'gaming',
    run(container) {
      screenShake(container, { duration: 600 })
      flash(container, { color: '#ff1744', duration: 200 })
      later(() => flash(container, { color: '#ff1744', duration: 200 }), 300)
      textPop(container, { text: 'BOSS BATTLE!', color: '#ff1744' })
      playSiren()
    },
  },
  {
    id: 'lightsaber-clash',
    name: 'Lightsaber Clash',
    tier: 'epic',
    category: 'screen',
    duration: 4600,
    assets: ['/images/light-saber.webp', '/sounds/light-sabers-fight.mp3'],
    run(container) {
      // The sample is 8.3s of fighting, cut to fit the Epic slot. It carries the hum and the
      // clashes itself, so the synth playLightsaberHum/playLightsaberClash are gone — layering
      // both just muddied it. Visual clashes now land on three beats to fill the longer run.
      popImage(container, { src: '/images/light-saber.webp', duration: 4400 })
      playSample('/sounds/light-sabers-fight.mp3', { maxDuration: 4400 })
      sweep(container, { color: '#39ff14' })

      later(() => {
        sweep(container, { color: '#ff3b3b' })
        flash(container, { color: '#ffffff', duration: 120 })
        screenShake(container, { duration: 220 })
      }, 260)

      later(() => {
        sweep(container, { color: '#39ff14' })
        screenShake(container, { duration: 220 })
      }, 640)

      later(() => {
        sweep(container, { color: '#ff3b3b' })
        flash(container, { color: '#ffffff', duration: 120 })
        screenShake(container, { duration: 300 })
      }, 1500)

      later(() => {
        textPop(container, { text: 'DUEL OF THE FATES', color: '#39ff14', duration: 2000 })
      }, 2400)
    },
  },
  {
    id: 'mic-drop',
    name: 'Mic Drop',
    tier: 'legendary',
    category: 'music',
    duration: 4700,
    assets: ['/sounds/drop-mic.mp3'],
    run(container) {
      // The Music & Hype crown, and until now one of the thinnest Legendaries — one fall and
      // a single impact beat. The 3.1s sample carries the audio the whole way, so the synth
      // rumble is gone; layering it only muddied the thud.
      const fallDuration = 900
      vignette(container, { duration: 4600, opacity: 0.85 })
      spotlightZoom(container, { duration: 900 })
      playSample('/sounds/drop-mic.mp3', { maxDuration: 3100 })
      dropImpact(container, { emoji: '🎤', size: 96, fallDuration, top: '48%' })

      later(() => {
        flash(container, { color: '#ffffff', duration: 160 })
        screenShake(container, { duration: 520 })
        ringPulse(container, { color: '#ffd166', rings: 3 })
        playThump()
      }, fallDuration)

      later(() => {
        equalizer(container, { bars: 24, duration: 2800 })
        confettiBurst({ colors: ['#ffd166', '#ffffff', '#f72585'], particleCount: 300, spread: 165 })
      }, 1500)

      later(() => {
        textPop(container, { text: 'MIC DROP', color: '#ffd166', duration: 2200 })
      }, 2500)
    },
  },

  // Coding & software dev

  {
    id: 'git-commit',
    name: 'Git Committed',
    tier: 'uncommon',
    category: 'coding',
    run(container) {
      playTypewriter(0.7)
      later(() => {
        textPop(container, { text: 'git commit -m "Shipped!" ✅', color: '#06d6a0' })
        confettiBurst({ colors: randomPalette(), particleCount: 70, spread: 80 })
        playCoin()
      }, 720)
    },
  },
  {
    id: 'stack-overflow',
    name: 'Stack Overflow',
    tier: 'rare',
    category: 'coding',
    run(container) {
      emojiRain(container, { emojis: CODE_SYMBOLS, count: 40 })
      playZap()
    },
  },
  {
    id: 'rubber-duck',
    name: 'Rubber Duck Debug',
    tier: 'common',
    category: 'coding',
    run(container) {
      particleBurst(container, {
        emojis: ['🦆'],
        count: 38,
        size: 68,
        minDistance: 240,
        maxDistance: 680,
      })
      playChime([440, 554.37, 659.25])
    },
  },
  {
    id: 'npm-install',
    name: 'npm install Complete',
    tier: 'uncommon',
    category: 'coding',
    assets: ['/images/jamming-cat-meme.gif'],
    run(container) {
      popImage(container, { src: '/images/jamming-cat-meme.gif' })
      confettiBurst({ colors: randomPalette(), particleCount: 120, spread: 100 })
      textPop(container, { text: '0 vulnerabilities 📦', color: '#06d6a0' })
      playCoin()
    },
  },
  {
    id: 'compile-success',
    name: 'Compile Success',
    tier: 'common',
    category: 'coding',
    run(container) {
      flash(container, { color: '#2ec4b6', duration: 150 })
      later(() => flash(container, { color: '#2ec4b6', duration: 150 }), 200)
      textPop(container, { text: 'BUILD SUCCESS', color: '#2ec4b6' })
      playBeepBoop()
      later(() => playFanfare(), 300)
    },
  },

  // Video game refs

  {
    id: 'mario-1up',
    name: '1-UP!',
    tier: 'rare',
    category: 'retro',
    assets: ['/images/mario.gif', '/sounds/mario-1-up.mp3'],
    run(container) {
      flyImageAcross(container, { src: '/images/mario.gif', width: 160, duration: 1700, top: '42%' })
      particleBurst(container, { emojis: ['🍄', '⭐', '🪙'], count: 34, size: 56, minDistance: 200, maxDistance: 560 })
      textPop(container, { text: '1-UP!', color: '#43b047' })
      playSample('/sounds/mario-1-up.mp3')
    },
  },
  {
    id: 'sonic-ring-dash',
    name: 'Ring Dash',
    tier: 'rare',
    category: 'retro',
    assets: ['/images/sonic.gif', '/sounds/sonic-ring.mp3'],
    run(container) {
      sweep(container, { color: '#3ad6ff' })
      later(() => sweep(container, { color: '#ffe066' }), 120)
      flyImageAcross(container, { src: '/images/sonic.gif', width: 260, duration: 1100, top: '42%' })
      ringBurst(container, { count: 28, size: 46, minDistance: 200, maxDistance: 560 })
      textPop(container, { text: 'RING DASH!', color: '#3ad6ff' })
      playSample('/sounds/sonic-ring.mp3')
    },
  },
  {
    id: 'street-fighter-hadouken',
    name: 'Hadouken!',
    tier: 'epic',
    category: 'retro',
    assets: ['/images/ryu-haduken.gif', '/sounds/hadouken.mp3'],
    run(container) {
      popImage(container, { src: '/images/ryu-haduken.gif', duration: 3600 })
      sweep(container, { color: '#66d9ff' })
      later(() => {
        sweep(container, { color: '#ffffff' })
        textPop(container, { text: 'HADOUKEN!', color: '#ff3b3b' })
        playSample('/sounds/hadouken.mp3')
      }, 1400)
    },
  },
  {
    id: 'tetris-clear',
    name: 'Tetris Clear!',
    tier: 'uncommon',
    category: 'retro',
    run(container) {
      tetrisClear(container, {
        onClear() {
          flash(container, { color: '#ffffff', duration: 200 })
          confettiBurst({ colors: randomPalette(), particleCount: 140, spread: 110 })
          textPop(container, { text: 'TETRIS!', color: '#ffe066' })
          playLineClear()
        },
      })
    },
  },

  // Iconic internet memes

  {
    id: 'rickroll',
    name: 'Rick Rolled!',
    tier: 'legendary',
    category: 'memes',
    assets: ['/images/rick-roll.webp', '/sounds/rickroll.mp3'],
    run(container) {
      popImage(container, { src: '/images/rick-roll.webp', duration: 4200 })
      flash(container, { color: '#ffd166', duration: 200 })
      particleBurst(container, { emojis: ['🕺', '🎵', '😎'], count: 26, size: 50, minDistance: 200, maxDistance: 560 })
      textPop(container, { text: 'RICK ROLLED!', color: '#ff3b81' })
      playSample('/sounds/rickroll.mp3')
    },
  },
  {
    id: 'flava-flav',
    name: 'Flava Flav Yeah Boy',
    tier: 'uncommon',
    category: 'memes',
    duration: 4200,
    assets: ['/images/flava-flav-yeah-boy.gif', '/sounds/flava-flav-yeah-boy.mp3'],
    run(container) {
      popImage(container, { src: '/images/flava-flav-yeah-boy.gif', duration: 4200 })
      confettiBurst({ colors: randomPalette(), particleCount: 150, spread: 120 })
      textPop(container, { text: 'YEAH BOYEEE!', color: '#ffd166' })
      playSample('/sounds/flava-flav-yeah-boy.mp3', { maxDuration: 4200 })
    },
  },
  {
    id: 'doge',
    name: 'Doge',
    tier: 'common',
    category: 'memes',
    duration: 4200,
    assets: ['/images/doge.gif', '/sounds/sans-in-doge-mode.mp3'],
    run(container) {
      popImage(container, { src: '/images/doge.gif', duration: 4200 })
      particleBurst(container, { emojis: ['🐕', '🐶'], count: 22, size: 60, minDistance: 180, maxDistance: 480 })
      textPop(container, { text: 'such wow', color: '#ffd166' })
      later(() => textPop(container, { text: 'very fun', color: '#f4a300' }), 260)
      later(() => textPop(container, { text: 'amaze', color: '#43b047' }), 520)
      playSample('/sounds/sans-in-doge-mode.mp3', { maxDuration: 4000 })
    },
  },
  {
    id: 'distracted-boyfriend',
    name: 'Distracted Boyfriend',
    tier: 'uncommon',
    category: 'memes',
    assets: ['/images/meme-love-triangle.webp', '/sounds/i-caught-you.mp3'],
    run(container) {
      popImage(container, { src: '/images/meme-love-triangle.webp' })
      particleBurst(container, { emojis: ['👀'], count: 20, size: 54, minDistance: 160, maxDistance: 440 })
      textPop(container, { text: 'CAUGHT LOOKING', color: '#ff6b6b' })
      playSample('/sounds/i-caught-you.mp3')
    },
  },
  {
    id: 'vader-nooo',
    name: 'NOOOOO!',
    tier: 'uncommon',
    category: 'screen',
    assets: ['/images/darth-vader-star-wars.gif', '/sounds/nooo.mp3'],
    run(container) {
      popImage(container, { src: '/images/darth-vader-star-wars.gif' })
      screenShake(container, { duration: 500 })
      textPop(container, { text: 'NOOOOO!', color: '#ff3b3b' })
      playSample('/sounds/nooo.mp3')
    },
  },
  {
    id: 'hello-there',
    name: 'Hello There',
    tier: 'rare',
    category: 'screen',
    duration: 2900,
    assets: ['/images/obi-wan.gif', '/sounds/obi-wan-hello-there.mp3'],
    run(container) {
      // Deliberately just the three lines — the joke is the line, not the light show.
      // The duration is declared because popImage's default is 2800ms, which the tier nominal
      // doesn't cover: the card used to appear while Obi-Wan was still on screen.
      popImage(container, { src: '/images/obi-wan.gif' })
      textPop(container, { text: 'Hello there.', color: '#66d9ff' })
      playSample('/sounds/obi-wan-hello-there.mp3')
    },
  },
  {
    id: 'dayman',
    name: 'Dayman',
    tier: 'uncommon',
    category: 'screen',
    duration: 3400,
    assets: ['/images/dayman.webp', '/sounds/daymanvsnightman.mp3'],
    run(container) {
      popImage(container, { src: '/images/dayman.webp', duration: 3400 })
      textPop(container, { text: 'CHAMPION OF THE SUN!', color: '#ffd166' })
      playSample('/sounds/daymanvsnightman.mp3')
    },
  },
  {
    id: 'frank-reynolds',
    name: 'Frank Reynolds',
    tier: 'uncommon',
    category: 'screen',
    duration: 2900,
    assets: ['/images/danny-devito-guns.gif', '/sounds/tink-ability-laser.mp3'],
    run(container) {
      // Swapped down from Rare so End Credits could take that slot. Duration is declared
      // because popImage defaults to 2800ms, which neither tier's nominal covers — the card
      // was arriving while the gif was still on screen.
      popImage(container, { src: '/images/danny-devito-guns.gif' })
      textPop(container, { text: 'PEW PEW PEW', color: '#ff3b3b' })
      playSample('/sounds/tink-ability-laser.mp3')
    },
  },
  {
    id: 'mind-magic',
    name: 'Mind Magic',
    tier: 'rare',
    category: 'memes',
    assets: ['/images/shadows.webp', '/sounds/matt-berry-mind-magic.mp3'],
    run(container) {
      popImage(container, { src: '/images/shadows.webp' })
      textPop(container, { text: 'MIND MAGIC', color: '#9b5de5' })
      playSample('/sounds/matt-berry-mind-magic.mp3')
    },
  },
  {
    id: 'bad-luck-brian',
    name: 'Bad Luck Brian',
    tier: 'common',
    category: 'memes',
    run(container) {
      screenShake(container, { duration: 250 })
      emojiRain(container, { emojis: ['⚡', '🌧️', '💀', '🪦'], count: 26 })
      textPop(container, { text: 'BAD LUCK', color: '#ff3b3b' })
      later(() => screenShake(container, { duration: 200 }), 900)
      playSadTrombone()
    },
  },
  {
    id: 'success-kid',
    name: 'Success Kid',
    tier: 'uncommon',
    category: 'memes',
    duration: 4500,
    assets: ['/images/success-kid.webp', '/sounds/success-kid-sting.mp3'],
    run(container) {
      popImage(container, { src: '/images/success-kid.webp', duration: 4500 })
      confettiBurst({ colors: randomPalette(), particleCount: 140, spread: 110 })
      particleBurst(container, { emojis: ['✊', '⭐', '🔥'], count: 26, size: 50, minDistance: 180, maxDistance: 500 })
      textPop(container, { text: 'SUCCESS!', color: '#ffd166' })
      playSample('/sounds/success-kid-sting.mp3', { maxDuration: 4500 })
    },
  },
  {
    id: 'this-is-fine',
    name: 'This Is Fine',
    tier: 'rare',
    category: 'memes',
    duration: 4200,
    assets: ['/images/this-is-fine-fire.gif', '/sounds/fine.mp3'],
    run(container) {
      popImage(container, { src: '/images/this-is-fine-fire.gif', duration: 4200 })
      flash(container, { color: '#ff8a3d', duration: 250 })
      particleBurst(container, { emojis: ['🔥'], count: 24, size: 48, minDistance: 160, maxDistance: 460, bias: 'up' })
      textPop(container, { text: 'THIS IS FINE.', color: '#ffb703' })
      playSample('/sounds/fine.mp3', { fromEnd: 4 })
    },
  },
  {
    id: 'bully-maguire',
    name: 'Bully Maguire',
    tier: 'epic',
    category: 'memes',
    duration: 5000,
    assets: ['/images/spiderdance.gif', '/sounds/bully-maguire-theme.mp3'],
    run(container) {
      popImage(container, { src: '/images/spiderdance.gif', duration: 4900 })
      textPop(container, { text: 'ITS DANCE TIME', color: '#7a5cff' })
      playSample('/sounds/bully-maguire-theme.mp3', { maxDuration: 5000 })
    },
  },
  {
    id: 'nyan-cat',
    name: 'Nyan Cat',
    tier: 'uncommon',
    category: 'music',
    duration: 3500,
    assets: ['/images/nyan-cat.gif', '/sounds/nyan-cat.mp3'],
    run(container) {
      const rainbow = ['#ff3b3b', '#ff9f1c', '#ffe066', '#43b047', '#3ad6ff', '#7a5cff']
      rainbow.forEach((color, i) => later(() => sweep(container, { color }), i * 90))
      flyImageAcross(container, { src: '/images/nyan-cat.gif', width: 360, duration: 3500, top: '42%' })
      particleBurst(container, { emojis: ['🌈', '⭐'], count: 20, size: 42, minDistance: 160, maxDistance: 440 })
      textPop(container, { text: 'NYAN!', color: '#ff6ad5' })
      playSample('/sounds/nyan-cat.mp3', { maxDuration: 3500 })
    },
  },
  {
    id: 'harlem-shake',
    name: 'Harlem Shake',
    tier: 'rare',
    category: 'music',
    assets: ['/sounds/the-harlem-shake.mp3', '/images/harlem-shake.webp'],
    run(container) {
      const dropDelay = 520
      const clipDuration = 5000
      playSample('/sounds/the-harlem-shake.mp3', { maxDuration: clipDuration })
      later(() => {
        popImage(container, { src: '/images/harlem-shake.webp', duration: clipDuration - dropDelay })
        screenShake(container, { duration: 700 })
        confettiBurst({ colors: randomPalette(), particleCount: 200, spread: 150 })
        particleBurst(container, { emojis: ['🎉', '🕺', '💃', '🔥'], count: 34, size: 50, minDistance: 200, maxDistance: 600 })
        textPop(container, { text: 'HARLEM SHAKE!', color: '#7a5cff' })
      }, dropDelay)
    },
  },
  {
    id: 'stonks',
    name: 'Stonks',
    tier: 'common',
    category: 'memes',
    run(container) {
      flash(container, { color: '#06d6a0', duration: 200 })
      particleBurst(container, {
        emojis: ['📈', '💹', '🤑'],
        count: 24,
        size: 50,
        minDistance: 180,
        maxDistance: 500,
        bias: 'up',
      })
      textPop(container, { text: 'STONKS', color: '#06d6a0' })
      playChaChing()
    },
  },

  // The sections above predate `category`, which is now a field on every entry — these
  // comments are just reading aids. Everything below is built on the newer primitives.

  // Coding & dev

  {
    id: 'merge-conflict',
    name: 'Merge Conflict',
    tier: 'common',
    category: 'coding',
    run(container) {
      typeText(container, {
        text: '<<<<<<< HEAD\n  your changes\n=======',
        color: '#ff6b6b',
        charMs: 26,
        hold: 600,
      })
      playErrorChord()
    },
  },
  {
    id: 'ci-pipeline',
    name: 'Pipeline Green',
    tier: 'uncommon',
    category: 'coding',
    run(container) {
      progressBar(container, {
        label: 'build › test › lint › deploy',
        segments: 4,
        duration: 1500,
        color: '#06d6a0',
        onComplete: () => {
          textPop(container, { text: 'ALL GREEN', color: '#06d6a0', duration: 1200 })
          playChime()
        },
      })
      playBeepBoop()
    },
  },

  // Retro arcade

  {
    id: 'space-invaders',
    name: 'Space Invaders',
    tier: 'uncommon',
    category: 'retro',
    assets: ['/sounds/space-invaders-march.mp3'],
    run(container) {
      pixelSprite(container, {
        rows: SPRITES.invader.rows,
        colors: SPRITES.invader.colors,
        cell: 16,
        duration: 1700,
      })
      playSample('/sounds/space-invaders-march.mp3', { maxDuration: 1800 })
      later(() => {
        particleBurst(container, { emojis: ['💥'], count: 12, size: 34 })
        playZap()
      }, 1150)
    },
  },

  // Music & hype

  {
    id: 'guitar-solo',
    name: 'Guitar Solo',
    tier: 'uncommon',
    category: 'music',
    duration: 2400,
    assets: ['/sounds/guitar-shred.mp3'],
    run(container) {
      equalizer(container, { bars: 26, duration: 2200 })
      particleBurst(container, { emojis: ['🎸', '🔥'], count: 14, bias: 'up', size: 40 })
      playSample('/sounds/guitar-shred.mp3', { maxDuration: 2400 })
    },
  },

  // Sports & victory

  {
    id: 'goooooal',
    name: 'Goooooal!',
    tier: 'uncommon',
    category: 'sports',
    duration: 4300,
    assets: ['/images/bicycle-kick.webp', '/sounds/goooooaall.mp3'],
    run(container) {
      // crowd-roar.mp3 was layered under the announcer here and has audible laughter in it, so
      // it's dropped — the announcer carries the moment on its own. The scream is 7s and gets
      // 4.2s of that, enough to keep the drawn-out part that makes it funny.
      playSample('/sounds/goooooaall.mp3', { maxDuration: 4200 })

      // The source is only 220x165, so it's shown at 340 rather than filling the screen —
      // any bigger and a grainy replay turns to mush. loop:1 holds the ball-in-net frame.
      popImage(container, { src: '/images/bicycle-kick.webp', width: 340, top: '50%', duration: 3800 })
      marquee(container, { text: 'G O O O O A L', color: '#ffd166', duration: 3600, top: '26%' })
      particleBurst(container, { emojis: ['⚽', '🥳'], count: 16, bias: 'up', size: 38 })

      // Frame-difference analysis puts the kick connecting at 2000ms, so the payoff lands
      // there rather than on an arbitrary offset.
      later(() => {
        screenShake(container, { duration: 320 })
        confettiBurst({ colors: ['#ffd166', '#ffffff', '#06d6a0'], particleCount: 280, spread: 165 })
        ringPulse(container, { color: '#ffd166', rings: 2 })
        particleBurst(container, { emojis: ['⚽'], count: 14, bias: 'up', size: 42 })
      }, 2000)
    },
  },

  // Cosmic & absurd

  {
    id: 'warp-speed',
    name: 'Warp Speed',
    tier: 'uncommon',
    category: 'cosmic',
    run(container) {
      starfield(container, { count: 90, duration: 1500 })
      playWhoosh(0.9)
      later(() => textPop(container, { text: 'PUNCH IT', color: '#00bbf9', duration: 1100 }), 700)
    },
  },
  {
    id: 'ufo-flyby',
    name: 'UFO Flyby',
    tier: 'uncommon',
    category: 'cosmic',
    assets: ['/images/ufo.png'],
    run(container) {
      trail(container, {
        src: '/images/ufo.png',
        size: 96,
        duration: 1500,
        top: '34%',
        colors: ['#39ff14', '#00f5d4'],
      })
      playBeepBoop()
    },
  },

  // Lights & chaos

  {
    id: 'blackout',
    name: 'Blackout',
    tier: 'legendary',
    category: 'lights',
    stage: 'white',
    run(container) {
      // The payload is the silence. Everything powers down, nothing happens for over a
      // second — long enough that the room starts wondering whether it broke — and then
      // all of it arrives at once.
      //
      // This is the one celebration that needs a white stage: on the default black one
      // there was nothing to go dark *from*, so the whole premise was invisible. The
      // vignette is solid rather than radial for the same reason — a radial one leaves the
      // centre of a white screen untouched, and the text sits in that centre. Text is gold
      // so it reads against white early and black late.
      vignette(container, { duration: 4800, opacity: 0.97, solid: true })
      playRumble(0.9)

      later(() => {
        flash(container, { color: '#ffffff', duration: 180 })
        screenShake(container, { duration: 500 })
        confettiBurst({ colors: randomPalette(), particleCount: 320 })
        fireworksBurst({ colors: randomPalette() })
        textPop(container, { text: 'AND THEN — EVERYTHING', color: '#ffd166', duration: 2200 })
        playFanfare()
        playAirhorn()
      }, 2600)

      later(() => {
        ringPulse(container, { color: '#ffd166', rings: 3 })
        playThump()
      }, 3150)
    },
  },
  {
    id: 'laser-grid',
    name: 'Laser Grid',
    tier: 'common',
    category: 'lights',
    run(container) {
      sweep(container, { color: '#39ff14' })
      later(() => sweep(container, { color: '#00f5d4' }), 180)
      playZap()
    },
  },
  {
    id: 'strobe-floor',
    name: 'Strobe Floor',
    tier: 'common',
    category: 'lights',
    run(container) {
      // Colour pulses rather than real flashes — the dance-floor look without going
      // anywhere near the photosensitivity ceiling.
      ringPulse(container, { color: '#f72585', rings: 3 })
      playArpeggio([392.0, 493.88, 587.33, 783.99])
    },
  },
  {
    id: 'power-surge',
    name: 'Power Surge',
    tier: 'rare',
    category: 'lights',
    duration: 3100,
    run(container) {
      // Flashes are spaced past ~340ms so runtime's limiter doesn't silently drop them.
      flash(container, { color: '#ffffff', duration: 140 })
      playZap()

      later(() => {
        flash(container, { color: '#ffd166', duration: 140 })
        playZap()
      }, 380)

      later(() => {
        vignette(container, { duration: 900, opacity: 0.95 })
        playRiser(0.8)
      }, 760)

      later(() => {
        flash(container, { color: '#ffffff', duration: 220 })
        confettiBurst({ colors: randomPalette() })
        textPop(container, { text: 'BACK ONLINE', color: '#ffd166', duration: 1400 })
        playPowerUp()
      }, 1700)
    },
  },
  {
    id: 'rm-rf',
    name: 'rm -rf /',
    tier: 'rare',
    category: 'coding',
    duration: 3400,
    run(container) {
      typeText(container, { text: '$ rm -rf /\nremoving everything...', color: '#ff6b6b', charMs: 38, hold: 500, top: '32%' })

      later(() => {
        emojiRain(container, { emojis: ['📁', '📄', '💾'], count: 30 })
        playWhoosh(0.7)
      }, 1250)

      later(() => {
        textPop(container, { text: 'just kidding', color: '#7cf', duration: 1300 })
        playErrorChord()
      }, 2100)
    },
  },
  {
    id: 'vim-exit',
    name: 'Escaped Vim',
    tier: 'epic',
    category: 'coding',
    duration: 3900,
    run(container) {
      typeText(container, { text: ':q\n:q!\n:wq\n:wq!!\nESC ESC :q', color: '#ffd166', charMs: 58, hold: 300, top: '34%' })
      playTypewriter(1.5)

      later(() => {
        textPop(container, { text: 'YOU ESCAPED VIM', color: '#06d6a0', duration: 1800 })
        confettiBurst({ colors: ['#06d6a0', '#ffd166', '#ffffff'] })
        playFanfare()
      }, 2100)
    },
  },
  {
    id: 'friday-deploy',
    name: 'Friday Deploy',
    tier: 'legendary',
    category: 'coding',
    duration: 6200,
    run(container) {
      typeText(container, { text: '$ npm run deploy --prod', color: '#7cf', charMs: 42, hold: 400, top: '28%' })

      later(() => {
        progressBar(container, { label: 'shipping to production', segments: 5, duration: 1600, color: '#ff6b6b', top: '52%' })
        playSiren(1.2)
      }, 1150)

      later(() => {
        flash(container, { color: '#ff1744', duration: 200 })
        screenShake(container, { duration: 600 })
        textPop(container, { text: 'IT IS FRIDAY', color: '#ff1744', duration: 1400 })
        playRumble(1)
      }, 2800)

      later(() => {
        vignette(container, { duration: 2000, opacity: 0.85 })
        textPop(container, { text: 'SOMEHOW IT WORKED', color: '#06d6a0', duration: 1900 })
        fireworksBurst({ colors: ['#06d6a0', '#ffd166', '#ffffff'] })
        playFanfare()
      }, 4200)
    },
  },
  {
    id: 'pacman-chomp',
    name: 'Pac-Man Chomp',
    tier: 'common',
    category: 'retro',
    duration: 2400,
    assets: ['/images/pacman.gif'],
    run(container) {
      // A chomp fires per dot via onEat rather than on a fixed interval, so the sound stays
      // locked to him actually reaching each one instead of drifting out of sync.
      eatPath(container, {
        src: '/images/pacman.gif',
        size: 84,
        duration: 2000,
        dots: 9,
        onEat: () => playChomp(),
      })
    },
  },
  {
    id: 'konami-code',
    name: 'Konami Code',
    tier: 'common',
    category: 'retro',
    run(container) {
      typeText(container, { text: '↑ ↑ ↓ ↓ ← → ← → B A', color: '#ffd166', charMs: 52, hold: 400, top: '44%' })
      playPowerUp()
    },
  },
  {
    id: 'coin-rush',
    name: 'Coin Rush',
    tier: 'common',
    category: 'retro',
    run(container) {
      particleBurst(container, { emojis: ['🪙'], count: 20, bias: 'up', size: 40 })
      ;[0, 90, 180, 270, 360, 450].forEach((at) => later(() => playCoin(), at))
    },
  },
  {
    id: 'extra-life',
    name: 'Extra Life',
    tier: 'uncommon',
    category: 'retro',
    run(container) {
      pixelSprite(container, { rows: SPRITES.heart.rows, colors: SPRITES.heart.colors, cell: 15, duration: 1700 })
      playPowerUp()
      later(() => textPop(container, { text: 'EXTRA LIFE', color: '#ff2d55', duration: 1300 }), 650)
    },
  },
  {
    id: 'final-boss',
    name: 'Final Boss Defeated',
    tier: 'legendary',
    category: 'retro',
    duration: 5600,
    assets: ['/images/boss-defeated.webp', '/sounds/8bit-boss-victory.mp3'],
    run(container) {
      // The source gif ran 42 frames at 500ms — 21 seconds, four times the Legendary budget,
      // and since the image plays from frame one you'd only ever have seen the build-up. It's
      // re-encoded at 130ms/frame, so the whole sequence fits in 5.46s and the defeat beat
      // (frame 23) lands at ~2990ms. Health bar drains into that moment.
      popImage(container, { src: '/images/boss-defeated.webp', width: 420, top: '38%', duration: 5400 })
      playRumble(1.2)

      progressBar(container, {
        label: 'BOSS',
        duration: 2900,
        color: '#ff1744',
        drain: true,
        top: '80%',
        onComplete: () => {
          screenShake(container, { duration: 520 })
          particleBurst(container, { emojis: ['💥'], count: 26, size: 46 })
          playSample('/sounds/8bit-boss-victory.mp3', { maxDuration: 3000 })
        },
      })

      later(() => {
        textPop(container, { text: 'BOSS DEFEATED', color: '#ffd166', duration: 2100 })
        confettiBurst({ colors: ['#ffd166', '#ff1744', '#ffffff'] })
      }, 3500)
    },
  },
  {
    id: 'achievement-unlocked',
    name: 'Achievement Unlocked',
    tier: 'common',
    category: 'gaming',
    run(container) {
      textPop(container, { text: '🏆 ACHIEVEMENT UNLOCKED', color: '#9be36d', duration: 1400 })
      playBeepBoop()
    },
  },
  {
    id: 'respawn',
    name: 'Respawn',
    tier: 'common',
    category: 'gaming',
    run(container) {
      textPop(container, { text: 'RESPAWNING…', color: '#00bbf9', duration: 1300 })
      playCountdownBlip()
      later(() => playCountdownBlip({ last: true }), 420)
    },
  },
  {
    id: 'critical-hit',
    name: 'Critical Hit',
    tier: 'common',
    category: 'gaming',
    run(container) {
      screenShake(container, { duration: 260 })
      textPop(container, { text: '9999  CRITICAL!', color: '#ff1744', duration: 1300 })
      playZap()
    },
  },
  {
    id: 'loot-crate',
    name: 'Loot Crate',
    tier: 'uncommon',
    category: 'gaming',
    duration: 4150,
    assets: ['/images/loot-crate.webp'],
    run(container) {
      // The crate animation runs 2.6s and bursts open right at the end. Frame-difference
      // analysis put its two big moments at 1250ms (the lid starting to give) and 2500ms
      // (the burst), so the beats land on those instead of the 720ms the still image used
      // to get. The webp is encoded loop:1 so it holds open rather than replaying.
      popImage(container, { src: '/images/loot-crate.webp', width: 260, top: '30%', duration: 3600 })
      playRiser(1.1)

      later(() => playThump(), 1250)

      later(() => {
        sweep(container, { color: '#ffd166' })
        ringPulse(container, { color: '#ffd166', rings: 3 })
        particleBurst(container, { emojis: ['✨', '💎', '🪙'], count: 20, bias: 'up', size: 38 })
        textPop(container, { text: 'LOOT!', color: '#ffd166', duration: 1600 })
        playChaChing()
      }, 2500)
    },
  },
  {
    id: 'skill-unlock',
    name: 'Skill Unlocked',
    tier: 'rare',
    category: 'gaming',
    run(container) {
      playRisingSweep()
      progressBar(container, {
        label: 'SKILL TREE',
        duration: 1500,
        color: '#9b5de5',
        onComplete: () => {
          ringPulse(container, { color: '#9b5de5', rings: 3 })
          textPop(container, { text: 'UNLOCKED', color: '#9b5de5', duration: 1400 })
          playPowerUp()
        },
      })
    },
  },
  {
    id: 'platinum-trophy',
    name: 'Platinum Trophy',
    tier: 'legendary',
    category: 'gaming',
    assets: ['/images/platinum-trophy.png', '/sounds/drum-roll.mp3'],
    run(container) {
      // Slow on purpose — a platinum is supposed to feel earned, not shouted.
      vignette(container, { duration: 5200, opacity: 0.9 })
      playSample('/sounds/drum-roll.mp3', { maxDuration: 1650 })

      later(() => {
        popImage(container, { src: '/images/platinum-trophy.png', width: 260, top: '30%', duration: 3200 })
        spotlightZoom(container, { duration: 1100 })
        playSpotlightSwell()
      }, 1550)

      later(() => {
        textPop(container, { text: 'PLATINUM', color: '#dfe7ff', duration: 2200 })
        confettiBurst({ colors: ['#dfe7ff', '#9fb4ff', '#ffffff'], particleCount: 280 })
        playFanfare()
      }, 3000)
    },
  },
  {
    id: 'dramatic-zoom',
    name: 'Dramatic Zoom',
    tier: 'common',
    category: 'screen',
    run(container) {
      spotlightZoom(container, { duration: 700 })
      playThump()
    },
  },
  {
    id: 'wilhelm-scream',
    name: 'Wilhelm Scream',
    tier: 'common',
    category: 'screen',
    duration: 2700,
    assets: ['/images/tropicthunder-babythrown.webp', '/sounds/wilhelm-scream.mp3'],
    run(container) {
      // Re-encoded at 35ms/frame (a 1.43x speedup, which also keeps this inside Common
      // territory). Frame-difference analysis put the biggest change at ~1470ms, but that's
      // the apex of motion — mid-flight — and the scream needs to start on the release, so
      // it's pulled half a second earlier by ear.
      popImage(container, { src: '/images/tropicthunder-babythrown.webp', width: 520, top: '44%', duration: 2600 })
      later(() => playSample('/sounds/wilhelm-scream.mp3'), 920)
    },
  },
  {
    id: 'end-credits',
    name: 'End Credits',
    tier: 'rare',
    category: 'screen',
    duration: 6400,
    assets: ['/sounds/stranger-things-5-end-credits-netflix-3.mp3'],
    run(container, { winner, names } = {}) {
      // The only effect that reads the roster: real names billed as absurd characters, with
      // the winner taking top billing. The context argument is optional everywhere else, so
      // the other 99 celebrations don't have to care about it.
      const star = winner ?? 'TONIGHT\'S SPEAKER'

      // Ends as the winner card lands rather than droning on underneath it. 10s was too much:
      // stopAll() only cuts audio on dismiss, so a long cap meant the theme kept playing for
      // as long as the card sat open. 6.6s covers the whole roll plus the FIN card.
      playSample('/sounds/stranger-things-5-end-credits-netflix-3.mp3', { maxDuration: 6600 })

      // Roll duration scales with the block count, because the crawl covers the viewport plus
      // its own height — adding lines without adding time would just speed the scroll up and
      // undo the readability.
      creditsRoll(container, {
        duration: 5300,
        fontSize: 28,
        lines: [
          { role: 'Directed by', name: 'THE DAILY STANDUP' },
          { role: 'Starring', name: star },
          ...buildCast(names, winner),
          ...pickSome(CREW_CREDITS, 3),
          pickSome(CLOSING_CARDS, 1)[0],
        ],
      })

      later(() => textPop(container, { text: 'FIN', color: '#eaeaf2', duration: 1400 }), 4900)
    },
  },
  {
    id: 'slow-mo-walk',
    name: 'Slow-Mo Walk Away',
    tier: 'common',
    category: 'screen',
    duration: 1900,
    run(container) {
      // Demoted from Rare, so it's tightened rather than left at 2850ms. Commons are ~43% of
      // all draws, and this one now appears roughly three times as often — the old length
      // would have made it a recurring drag on a standup.
      vignette(container, { duration: 1800, opacity: 0.8 })
      particleBurst(container, { emojis: ['💥', '🔥'], count: 20, size: 44 })
      screenShake(container, { duration: 360 })
      playThump()

      later(() => {
        trail(container, { emoji: '🕶️', size: 72, duration: 1200, top: '52%', colors: ['#ff6b6b', '#ffd166'] })
        textPop(container, { text: "DON'T LOOK BACK", color: '#ffd166', duration: 1300 })
      }, 450)
    },
  },
  {
    id: 'dj-scratch',
    name: 'DJ Scratch',
    tier: 'common',
    category: 'music',
    assets: ['/sounds/record-scratch.mp3'],
    run(container) {
      sweep(container, { color: '#f72585' })
      playSample('/sounds/record-scratch.mp3', { maxDuration: 1400 })
    },
  },
  {
    id: 'more-cowbell',
    name: 'More Cowbell',
    tier: 'uncommon',
    category: 'music',
    duration: 4100,
    assets: ['/sounds/gotta-have-more-cowbell.mp3', '/sounds/cowbell.mp3'],
    run(container) {
      // The demand, then the delivery. Walken's line runs 2.17s, so the cowbell starts the
      // moment he finishes rather than talking over him, and it's capped at 1.8s of the 4.3s
      // clip — long enough for the rhythm to register without dragging.
      playSample('/sounds/gotta-have-more-cowbell.mp3', { maxDuration: 2200 })
      textPop(container, { text: 'MORE COWBELL', color: '#ffd166', duration: 1900 })

      later(() => {
        playSample('/sounds/cowbell.mp3', { maxDuration: 1800 })
        particleBurst(container, { emojis: ['🔔'], count: 18, bias: 'up', size: 40 })
        ringPulse(container, { color: '#ffd166', rings: 2 })
      }, 2200)
    },
  },
  {
    id: 'choir-of-angels',
    name: 'Choir of Angels',
    tier: 'rare',
    category: 'music',
    duration: 2950,
    run(container) {
      // choir-swell.mp3 isn't in public/sounds yet — this is the synth stand-in, and the
      // sample can drop in later without touching the choreography.
      spotlightZoom(container, { duration: 1200 })
      playSpotlightSwell()

      later(() => {
        sweep(container, { color: '#fff6e0' })
        particleBurst(container, { emojis: ['😇', '✨'], count: 18, bias: 'up', size: 40 })
        playChime([523.25, 659.25, 783.99, 1046.5])
      }, 700)

      later(() => textPop(container, { text: 'HALLELUJAH', color: '#fff6e0', duration: 1600 }), 1350)
    },
  },
  {
    id: 'bass-drop',
    name: 'Bass Drop',
    tier: 'epic',
    category: 'music',
    duration: 4000,
    assets: ['/sounds/bass-drop.mp3'],
    run(container) {
      // The sample carries its own build, so the visuals hold until the drop lands.
      playSample('/sounds/bass-drop.mp3', { maxDuration: 4000 })
      vignette(container, { duration: 3400, opacity: 0.88 })

      later(() => {
        equalizer(container, { bars: 28, duration: 2400 })
        screenShake(container, { duration: 700 })
        flash(container, { color: '#ffffff', duration: 200 })
        confettiBurst({ colors: ['#f72585', '#7209b7', '#4cc9f0'], particleCount: 300 })
        textPop(container, { text: 'DROP', color: '#4cc9f0', duration: 1800 })
      }, 1600)
    },
  },
  {
    id: 'hole-in-one',
    name: 'Hole in One',
    tier: 'common',
    category: 'sports',
    duration: 3900,
    assets: ['/images/golf-hole-in-one.webp', '/sounds/hole-in-one-wii-sports.mp3'],
    run(container) {
      // The ball drops at 2400ms by frame-difference analysis, so the payoff sits there rather
      // than at an arbitrary offset. Source is 220x180, shown at 340 — beyond that a small
      // replay goes to mush. loop:1 holds the ball-in-cup frame.
      playSample('/sounds/hole-in-one-wii-sports.mp3', { maxDuration: 3900 })
      popImage(container, { src: '/images/golf-hole-in-one.webp', width: 340, top: '46%', duration: 3500 })

      later(() => {
        ringPulse(container, { color: '#06d6a0', rings: 2 })
        particleBurst(container, { emojis: ['⛳'], count: 14, bias: 'up', size: 38 })
        textPop(container, { text: 'HOLE IN ONE', color: '#06d6a0', duration: 1500 })
      }, 2400)
    },
  },
  {
    id: 'photo-finish',
    name: 'Photo Finish',
    tier: 'common',
    category: 'sports',
    run(container) {
      sweep(container, { color: '#ffffff' })
      textPop(container, { text: 'PHOTO FINISH', color: '#ffffff', duration: 1300 })
      playCountdownBlip({ last: true })
    },
  },
  {
    id: 'the-wave',
    name: 'The Wave',
    tier: 'common',
    category: 'sports',
    run(container) {
      // crowd-wave-swell.mp3 is still outstanding, so this rides on synth for now.
      particleBurst(container, { emojis: ['🙌'], count: 22, bias: 'up', size: 42 })
      playRisingSweep()
    },
  },
  {
    id: 'checkered-flag',
    name: 'Checkered Flag',
    tier: 'uncommon',
    category: 'sports',
    assets: ['/images/checkered-flag.png', '/sounds/f1-engine-pass.mp3'],
    run(container) {
      trail(container, {
        src: '/images/checkered-flag.png',
        size: 120,
        duration: 1700,
        top: '40%',
        colors: ['#ffffff', '#111111'],
      })
      playSample('/sounds/f1-engine-pass.mp3', { maxDuration: 2000 })
    },
  },
  {
    id: 'slam-dunk',
    name: 'Slam Dunk',
    tier: 'uncommon',
    category: 'sports',
    duration: 2200,
    assets: ['/sounds/net-swish-glass.mp3'],
    run(container) {
      dropImpact(container, { emoji: '🏀', size: 78, fallDuration: 700 })
      playSample('/sounds/net-swish-glass.mp3', { maxDuration: 2200 })

      later(() => {
        screenShake(container, { duration: 400 })
        particleBurst(container, { emojis: ['💠', '✨'], count: 20, size: 34 })
      }, 700)
    },
  },
  {
    id: 'knockout',
    name: 'Knockout',
    tier: 'rare',
    category: 'sports',
    duration: 3550,
    assets: ['/sounds/boxing-bell-count.mp3'],
    run(container) {
      playSample('/sounds/boxing-bell-count.mp3', { maxDuration: 3000 })
      screenShake(container, { duration: 400 })
      particleBurst(container, { emojis: ['🥊', '💥'], count: 18, size: 44 })

      later(() => textPop(container, { text: '…8 …9 …10', color: '#ffffff', duration: 1400 }), 950)

      later(() => {
        textPop(container, { text: 'K.O.', color: '#ff1744', duration: 1600 })
        playThump()
      }, 1950)
    },
  },
  {
    id: 'podium',
    name: 'Podium',
    tier: 'rare',
    category: 'sports',
    duration: 3000,
    assets: ['/images/podium.png', '/sounds/olympic-fanfare.mp3'],
    run(container) {
      popImage(container, { src: '/images/podium.png', width: 280, top: '34%', duration: 2600 })
      playSample('/sounds/olympic-fanfare.mp3', { maxDuration: 3000 })

      later(() => {
        textPop(container, { text: 'FIRST PLACE', color: '#ffd166', duration: 1700 })
        confettiBurst({ colors: ['#ffd166', '#ffffff'] })
      }, 1150)
    },
  },
  {
    id: 'trophy-lift',
    name: 'Trophy Lift',
    tier: 'epic',
    category: 'sports',
    assets: ['/images/trophy.png', '/sounds/crowd-roar.mp3'],
    run(container) {
      vignette(container, { duration: 3400, opacity: 0.85 })
      playSample('/sounds/crowd-roar.mp3', { maxDuration: 3400 })

      later(() => {
        popImage(container, { src: '/images/trophy.png', width: 240, top: '30%', duration: 2600 })
        spotlightZoom(container, { duration: 1000 })
        playSpotlightSwell()
      }, 520)

      later(() => {
        fireworksBurst({ colors: ['#ffd166', '#ffffff', '#ff6b6b'] })
        textPop(container, { text: 'CHAMPION', color: '#ffd166', duration: 2000 })
      }, 1750)
    },
  },
  {
    id: 'championship-parade',
    name: 'Championship Parade',
    tier: 'legendary',
    category: 'sports',
    duration: 6000,
    assets: ['/sounds/stadium-parade-brass.mp3'],
    run(container) {
      vignette(container, { duration: 5600, opacity: 0.82 })
      playSample('/sounds/stadium-parade-brass.mp3', { maxDuration: 6000 })
      marquee(container, {
        text: 'CHAMPIONS · PARADE · DOWNTOWN',
        color: '#ffd166',
        duration: 5200,
        top: '24%',
        repeatCount: 3,
      })
      ;[0, 900, 1800, 2700, 3600].forEach((at) =>
        later(() => confettiBurst({ colors: randomPalette(), particleCount: 220 }), at),
      )

      later(() => emojiRain(container, { emojis: ['🎊', '🎉', '🏆'], count: 50 }), 1250)

      later(() => {
        textPop(container, { text: 'CHAMPIONSHIP PARADE', color: '#ffd166', duration: 2400 })
        playAirhorn()
      }, 3500)
    },
  },
  {
    id: 'teleport',
    name: 'Teleport',
    tier: 'common',
    category: 'cosmic',
    run(container) {
      particleBurst(container, { emojis: ['✨'], count: 24, size: 30 })
      playWhoosh(0.4)
    },
  },
  {
    id: 'rubber-chicken',
    name: 'Rubber Chicken',
    tier: 'common',
    category: 'cosmic',
    assets: ['/images/rubber-chicken.png'],
    run(container) {
      popImage(container, { src: '/images/rubber-chicken.png', width: 200, duration: 1400 })
      playSadTrombone()
    },
  },
  {
    id: 'mystery-box',
    name: 'Mystery Box',
    tier: 'common',
    category: 'cosmic',
    run(container) {
      textPop(container, { text: '❓', color: '#ffd166', duration: 1300 })
      particleBurst(container, { emojis: ['🎁', '❓', '✨'], count: 14, size: 36 })
      playPop()
    },
  },
  {
    id: 'portal',
    name: 'Portal',
    tier: 'uncommon',
    category: 'cosmic',
    run(container) {
      ringPulse(container, { color: '#ff9f1c', rings: 2 })
      playWhoosh(0.6)

      later(() => {
        ringPulse(container, { color: '#00bbf9', rings: 2 })
        particleBurst(container, { emojis: ['🌀'], count: 14, size: 40 })
        playWhoosh(0.6)
      }, 620)
    },
  },
  {
    id: 'alien-abduction',
    name: 'Alien Abduction',
    tier: 'rare',
    category: 'cosmic',
    duration: 3050,
    assets: ['/images/ufo.png'],
    run(container) {
      vignette(container, { duration: 2700, opacity: 0.88 })
      popImage(container, { src: '/images/ufo.png', width: 200, top: '20%', duration: 2400 })
      playBeepBoop()

      later(() => {
        sweep(container, { color: '#39ff14' })
        particleBurst(container, { emojis: ['🛸', '👽', '✨'], count: 18, bias: 'up', size: 38 })
        playRisingSweep()
      }, 820)

      later(() => textPop(container, { text: 'TAKEN', color: '#39ff14', duration: 1500 }), 1550)
    },
  },
  {
    id: 'time-warp',
    name: 'Time Warp',
    tier: 'rare',
    category: 'cosmic',
    duration: 3050,
    run(container) {
      starfield(container, { count: 60, duration: 1800, color: '#c8b6ff' })
      playRiser(1.2)

      later(() => {
        ringPulse(container, { color: '#c8b6ff', rings: 4 })
        particleBurst(container, { emojis: ['⏰', '🕰️'], count: 16, size: 40 })
      }, 720)

      later(() => {
        textPop(container, { text: 'TIME WARP', color: '#c8b6ff', duration: 1600 })
        playWhoosh(0.8)
      }, 1450)
    },
  },
  {
    id: 'black-hole',
    name: 'Black Hole',
    tier: 'epic',
    category: 'cosmic',
    duration: 4050,
    run(container) {
      vignette(container, { duration: 3400, opacity: 0.95 })
      starfield(container, { count: 80, duration: 1600, color: '#9b5de5' })
      playRumble(1.6)

      later(() => {
        ringPulse(container, { color: '#9b5de5', rings: 4 })
        screenShake(container, { duration: 700 })
      }, 920)

      later(() => {
        flash(container, { color: '#ffffff', duration: 220 })
        confettiBurst({ colors: ['#9b5de5', '#f72585', '#ffffff'], particleCount: 300 })
        textPop(container, { text: 'BIG BANG', color: '#ffffff', duration: 1900 })
        playThump()
        playFanfare()
      }, 2150)
    },
  },
  {
    id: 'cosmic-ascension',
    name: 'Cosmic Ascension',
    tier: 'legendary',
    category: 'cosmic',
    duration: 6350,
    run(container) {
      // choir-swell.mp3 will replace the synth swell here once it lands; the choreography
      // won't need to change.
      vignette(container, { duration: 5400, opacity: 0.93 })
      starfield(container, { count: 100, duration: 2600, color: '#ffffff' })
      playRiser(2)

      later(() => {
        spotlightZoom(container, { duration: 1400 })
        playSpotlightSwell()
      }, 1850)

      later(() => {
        sweep(container, { color: '#fff6e0' })
        particleBurst(container, { emojis: ['✨', '🌟'], count: 26, bias: 'up', size: 42 })
        playChime([523.25, 659.25, 783.99, 1046.5, 1318.51])
      }, 2950)

      later(() => {
        textPop(container, { text: 'ASCENDED', color: '#fff6e0', duration: 2400 })
        fireworksBurst({ colors: ['#fff6e0', '#c8b6ff', '#ffffff'] })
        playFanfare()
      }, 3950)
    },
  },
]

// The draw itself lives in scoring.js as pickWeightedCelebration, which weights by tier
// and biases toward celebrations nobody has collected yet. It takes CELEBRATIONS as an
// argument rather than importing it, so the scoring logic stays testable without pulling
// in canvas-confetti and this module's CSS.

// Some meme gifs are several megabytes, so a cold cache means the reveal animation
// plays against empty space. The celebration is chosen when the spin starts, which
// buys the whole spin duration to warm the cache before the overlay appears.
export function preloadCelebration(celebration) {
  celebration?.assets?.forEach((src) => {
    if (src.startsWith('/sounds/')) preloadAudio(src)
    else preloadImage(src)
  })
}
