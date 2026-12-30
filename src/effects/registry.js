import { confettiBurst, screenShake, flash, textPop, equalizer, lasers } from './primitives'
import * as vim from './epic/vim'
import * as maguire from './epic/maguire'
import * as hadouken from './epic/hadouken'
import * as lightsaber from './epic/lightsaber'
import * as trophy from './epic/trophy'
import * as mario from './rare/mario'
import * as sonic from './rare/sonic'
import * as drop from './rare/drop'
import * as overflow from './rare/overflow'
import * as rmrf from './rare/rmrf'
import * as skill from './rare/skill'
import * as abduction from './rare/abduction'
import * as timewarp from './rare/timewarp'
import * as credits from './rare/credits'
import * as drumroll from './rare/drumroll'
import * as surge from './rare/surge'
import * as choir from './rare/choir'
import * as knockout from './rare/knockout'
import * as podium from './rare/podium'
import * as micdrop from './rare/micdrop'
import * as hellothere from './rare/hellothere'
import * as mindmagic from './rare/mindmagic'
import * as fine from './rare/fine'
import * as flavaFlavScene from './uncommon/flava-flav'
import * as distractedBoyfriendScene from './uncommon/distracted-boyfriend'
import * as vaderNoooScene from './uncommon/vader-nooo'
import * as daymanScene from './uncommon/dayman'
import * as frankReynoldsScene from './uncommon/frank-reynolds'
import * as discoFlashScene from './uncommon/disco-flash'
import * as emojiRainScene from './uncommon/emoji-rain'
import * as spotlightZoomScene from './uncommon/spotlight-zoom'
import * as balloonRiseScene from './uncommon/balloon-rise'
import * as glitchOutScene from './uncommon/glitch-out'
import * as gitCommitScene from './uncommon/git-commit'
import * as npmInstallScene from './uncommon/npm-install'
import * as ciPipelineScene from './uncommon/ci-pipeline'
import * as bounceTadaScene from './uncommon/bounce-tada'
import * as extraLifeScene from './uncommon/extra-life'
import * as powerUpScene from './uncommon/power-up'
import * as superEffectiveScene from './uncommon/super-effective'
import * as tetrisClearScene from './uncommon/tetris-clear'
import * as spaceInvadersScene from './uncommon/space-invaders'
import * as lootCrateScene from './uncommon/loot-crate'
import * as successKidScene from './uncommon/success-kid'
import * as nyanCatScene from './uncommon/nyan-cat'
import * as guitarSoloScene from './uncommon/guitar-solo'
import * as moreCowbellScene from './uncommon/more-cowbell'
import * as goooooalScene from './uncommon/goooooal'
import * as warpSpeedScene from './uncommon/warp-speed'
import * as ufoFlybyScene from './uncommon/ufo-flyby'
import * as portalScene from './uncommon/portal'
import * as checkeredFlagScene from './uncommon/checkered-flag'
import * as slamDunkScene from './uncommon/slam-dunk'
import * as dogeScene from './common/doge'
import * as dramaticZoomScene from './common/dramatic-zoom'
import * as wilhelmScreamScene from './common/wilhelm-scream'
import * as slowMoWalkScene from './common/slow-mo-walk'
import * as holeInOneScene from './common/hole-in-one'
import * as confettiCannonScene from './common/confetti-cannon'
import * as partyPopperScene from './common/party-popper'
import * as starBurstScene from './common/star-burst'
import * as cameraFlashScene from './common/camera-flash'
import * as laserGridScene from './common/laser-grid'
import * as applauseScene from './common/applause'
import * as airhornHypeScene from './common/airhorn-hype'
import * as strobeFloorScene from './common/strobe-floor'
import * as djScratchScene from './common/dj-scratch'
import * as theWaveScene from './common/the-wave'
import * as pacmanChompScene from './common/pacman-chomp'
import * as konamiCodeScene from './common/konami-code'
import * as coinRushScene from './common/coin-rush'
import * as achievementUnlockedScene from './common/achievement-unlocked'
import * as criticalHitScene from './common/critical-hit'
import * as rubberDuckScene from './common/rubber-duck'
import * as compileSuccessScene from './common/compile-success'
import * as mergeConflictScene from './common/merge-conflict'
import * as badLuckBrianScene from './common/bad-luck-brian'
import * as stonksScene from './common/stonks'
import * as respawnScene from './common/respawn'
import * as photoFinishScene from './common/photo-finish'
import * as teleportScene from './common/teleport'
import * as rubberChickenScene from './common/rubber-chicken'
import * as mysteryBoxScene from './common/mystery-box'
import * as harlemShakeScene from './legendary/harlem-shake'
import * as backToTheFutureScene from './legendary/back-to-the-future'
import * as finalBossScene from './legendary/final-boss'
import * as rickrollScene from './legendary/rickroll'
import * as fridayDeployScene from './legendary/friday-deploy'
import * as cosmicAscensionScene from './legendary/cosmic-ascension'
import * as blackoutScene from './legendary/blackout'
import * as platinumTrophyScene from './legendary/platinum-trophy'
import * as bossBattleScene from './epic/boss-battle'
import * as matrixRainScene from './epic/matrix-rain'
import * as bassDropScene from './epic/bass-drop'
import { boardBlast, danceWall, doubleRainbow, eventHorizon } from './epics'
import { championFreeze, cinema, realFireworks, toastScene } from './scenes'
import {
  playChime,
  playClink,
  playCountdownBlip,
  playFanfare,
  playRiser,
  playRisingSweep,
  playRumble,
  playSadTrombone,
  playSample,
  playThump,
  playWhoosh,
} from './sound'
import { later, preloadImage, preloadAudio } from './runtime'

const PALETTES = [
  ['#ff6b6b', '#ffd166', '#06d6a0', '#118ab2', '#8338ec'],
  ['#ff9f1c', '#ffbf69', '#ffffff', '#2ec4b6', '#011627'],
  ['#f72585', '#b5179e', '#7209b7', '#560bad', '#480ca8'],
  ['#00f5d4', '#00bbf9', '#9b5de5', '#f15bb5', '#fee440'],
]

function randomPalette() {
  return PALETTES[Math.floor(Math.random() * PALETTES.length)]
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
    ...confettiCannonScene,
  },
  {
    id: 'firework-shower',
    name: "Here's to You",
    tier: 'legendary',
    category: 'party',
    duration: 6300,
    assets: ['/images/toast.webp', '/images/toast-front.webp', '/sounds/fireworks-finale.mp3'],
    // The id is from an older version. The board keys collection state off ids, so renaming
    // one would orphan everyone's progress; the same goes for the other Legendaries below.
    stage: 'linear-gradient(#03040f, #101437 70%, #2a2350)',
    run(container, { winner } = {}) {
      const fireworks = () =>
        realFireworks(container, {
          duration: 6300,
          colors: ['#ffd166', '#ff5d8f', '#7bdff2', '#c8b6ff', '#fff3c9'],
          // Kept to the sides and the top, which is where the sky is in the picture.
          shots: [
            [1500, 0.85, 0.3], [2000, 0.12, 0.25], [2300, 0.78, 0.18], [2650, 0.08, 0.2], [2800, 0.92, 0.3], [3200, 0.2, 0.12],
            [3300, 0.75, 0.35], [3700, 0.88, 0.15], [3800, 0.1, 0.35], [4100, 0.7, 0.2], [4250, 0.95, 0.4], [4400, 0.18, 0.2],
          ],
        })
      toastScene(container, { name: winner ?? 'YOU', duration: 6300, fireworks })
      playSample('/sounds/fireworks-finale.mp3', { maxDuration: 6000 })
      later(() => {
        playClink()
        playFanfare()
      }, 2600)
    },
  },
  {
    id: 'disco-flash',
    name: 'Morning Fever',
    tier: 'uncommon',
    category: 'lights',
    ...discoFlashScene,
  },
  {
    id: 'emoji-rain',
    name: 'Emoji Forecast',
    tier: 'uncommon',
    category: 'party',
    ...emojiRainScene,
  },
  {
    id: 'rainbow-pulse',
    name: 'Double Rainbow',
    tier: 'rare',
    category: 'party',
    duration: 4200,
    run(container) {
      doubleRainbow(container, { duration: 4200 })
      playRisingSweep()
      later(() => playChime([523.25, 659.25, 783.99, 1046.5]), 1000)
      later(() => {
        confettiBurst({ colors: ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'], particleCount: 220, spread: 170 })
        playFanfare()
      }, 1700)
    },
  },
  {
    id: 'spotlight-zoom',
    name: 'Just a Box',
    tier: 'uncommon',
    category: 'lights',
    ...spotlightZoomScene,
  },
  {
    id: 'party-popper',
    name: 'Party Popper',
    tier: 'common',
    category: 'party',
    ...partyPopperScene,
  },
  {
    id: 'star-burst',
    name: 'Gold Star',
    tier: 'common',
    category: 'party',
    ...starBurstScene,
  },
  {
    id: 'drumroll-reveal',
    name: 'Drumroll Reveal',
    tier: 'rare',
    category: 'party',
    ...drumroll,
  },
  {
    id: 'balloon-rise',
    name: 'Up Next',
    tier: 'uncommon',
    category: 'party',
    ...balloonRiseScene,
  },
  {
    id: 'everybody-dance-now',
    name: 'Everybody Dance Now',
    tier: 'epic',
    category: 'party',
    duration: 5600,
    assets: ['/images/everyone-dance-now.webp', '/sounds/everybody-dance.mp3'],
    run(container) {
      danceWall(container, { src: '/images/everyone-dance-now.webp', duration: 5600 })
      playSample('/sounds/everybody-dance.mp3', { maxDuration: 5500 })
      later(() => lasers(container, { colors: ['#ffd166', '#4cc9f0', '#39ff14'], beams: 8, duration: 4600 }), 800)
      equalizer(container, { bars: 28, duration: 5500, height: 130 })
      ;[1270, 3110, 4420].forEach((at) =>
        later(() => {
          confettiBurst({ colors: randomPalette(), particleCount: 200, spread: 170 })
          screenShake(container, { duration: 180 })
        }, at),
      )
    },
  },
  {
    id: 'camera-flash',
    name: 'Say Cheese',
    tier: 'common',
    category: 'lights',
    ...cameraFlashScene,
  },
  {
    id: 'matrix-rain',
    name: 'Wake Up',
    tier: 'epic',
    category: 'lights',
    ...matrixRainScene,
  },
  {
    id: 'glitch-out',
    name: 'Stand-up Crashed',
    tier: 'uncommon',
    category: 'lights',
    ...glitchOutScene,
  },
  {
    id: 'shockwave',
    name: 'Shockwave',
    tier: 'rare',
    category: 'lights',
    duration: 4600,
    run(container) {
      const blast = 1000
      boardBlast(container, { blast, duration: 4600 })
      ;[250, 500, 750].forEach((at) => later(() => playCountdownBlip(), at))
      later(() => {
        flash(container, { color: '#ffffff', duration: 200 })
        screenShake(container, { duration: 700 })
        playThump()
        playRumble(1.4)
        playWhoosh(0.7)
      }, blast)
      later(() => playSadTrombone(), blast + 2400)
    },
  },
  {
    id: 'applause',
    name: 'Applause',
    tier: 'common',
    category: 'music',
    ...applauseScene,
  },
  {
    id: 'airhorn-hype',
    name: 'Airhorn Hype',
    tier: 'common',
    category: 'music',
    ...airhornHypeScene,
  },
  {
    id: 'bounce-tada',
    name: 'Ta-Da!',
    tier: 'uncommon',
    category: 'party',
    ...bounceTadaScene,
  },

  // Pop culture

  {
    id: 'power-up',
    name: 'Power Up!',
    tier: 'uncommon',
    category: 'gaming',
    ...powerUpScene,
  },
  {
    id: 'super-effective',
    name: 'Super Effective!',
    tier: 'uncommon',
    category: 'gaming',
    ...superEffectiveScene,
  },
  {
    id: 'back-to-the-future',
    name: '88 Miles Per Hour',
    tier: 'legendary',
    category: 'screen',
    ...backToTheFutureScene,
  },
  {
    id: 'legendary-drop',
    name: 'Legendary Drop',
    tier: 'rare',
    category: 'gaming',
    ...drop,
  },
  {
    id: 'boss-battle',
    name: 'Boss Battle',
    tier: 'epic',
    category: 'gaming',
    ...bossBattleScene,
  },
  {
    id: 'lightsaber-clash',
    name: 'Lightsaber Clash',
    tier: 'epic',
    category: 'screen',
    ...lightsaber,
  },
  {
    id: 'mic-drop',
    name: 'Mic Drop',
    tier: 'rare',
    category: 'music',
    ...micdrop,
  },

  // Coding & software dev

  {
    id: 'git-commit',
    name: 'Git Committed',
    tier: 'uncommon',
    category: 'coding',
    ...gitCommitScene,
  },
  {
    id: 'stack-overflow',
    name: 'Stack Overflow',
    tier: 'rare',
    category: 'coding',
    ...overflow,
  },
  {
    id: 'rubber-duck',
    name: 'Rubber Duck Debug',
    tier: 'common',
    category: 'coding',
    ...rubberDuckScene,
  },
  {
    id: 'npm-install',
    name: 'npm install',
    tier: 'uncommon',
    category: 'coding',
    ...npmInstallScene,
  },
  {
    id: 'compile-success',
    name: 'Compile Success',
    tier: 'common',
    category: 'coding',
    ...compileSuccessScene,
  },

  // Video game refs

  {
    id: 'mario-1up',
    name: '1-UP!',
    tier: 'rare',
    category: 'retro',
    ...mario,
  },
  {
    id: 'sonic-ring-dash',
    name: 'Ring Dash',
    tier: 'rare',
    category: 'retro',
    ...sonic,
  },
  {
    id: 'street-fighter-hadouken',
    name: 'Hadouken!',
    tier: 'epic',
    category: 'retro',
    ...hadouken,
  },
  {
    id: 'tetris-clear',
    name: 'Four Lines, One DONE',
    tier: 'uncommon',
    category: 'retro',
    ...tetrisClearScene,
  },

  // Iconic internet memes

  {
    id: 'rickroll',
    name: 'Rick Rolled!',
    tier: 'legendary',
    category: 'memes',
    ...rickrollScene,
  },
  {
    id: 'flava-flav',
    name: 'Flava Flav Yeah Boy',
    tier: 'uncommon',
    category: 'memes',
    ...flavaFlavScene,
  },
  {
    id: 'doge',
    name: 'Doge',
    tier: 'common',
    category: 'memes',
    ...dogeScene,
  },
  {
    id: 'distracted-boyfriend',
    name: 'Distracted Boyfriend',
    tier: 'uncommon',
    category: 'memes',
    ...distractedBoyfriendScene,
  },
  {
    id: 'vader-nooo',
    name: 'NOOOOO!',
    tier: 'uncommon',
    category: 'screen',
    ...vaderNoooScene,
  },
  {
    id: 'hello-there',
    name: 'Hello There',
    tier: 'rare',
    category: 'screen',
    ...hellothere,
  },
  {
    id: 'dayman',
    name: 'Dayman',
    tier: 'uncommon',
    category: 'screen',
    ...daymanScene,
  },
  {
    id: 'frank-reynolds',
    name: 'Frank Reynolds',
    tier: 'uncommon',
    category: 'screen',
    ...frankReynoldsScene,
  },
  {
    id: 'mind-magic',
    name: 'Mind Magic',
    tier: 'rare',
    category: 'memes',
    ...mindmagic,
  },
  {
    id: 'bad-luck-brian',
    name: 'Bad Luck Build',
    tier: 'common',
    category: 'memes',
    ...badLuckBrianScene,
  },
  {
    id: 'success-kid',
    name: 'Brent Rambo Approves',
    tier: 'uncommon',
    category: 'memes',
    ...successKidScene,
  },
  {
    id: 'this-is-fine',
    name: 'This Is Fine',
    tier: 'rare',
    category: 'memes',
    ...fine,
  },
  {
    id: 'bully-maguire',
    name: 'Bully Maguire',
    tier: 'epic',
    category: 'memes',
    ...maguire,
  },
  {
    id: 'nyan-cat',
    name: 'Nyan Cat',
    tier: 'uncommon',
    category: 'music',
    ...nyanCatScene,
  },
  {
    id: 'harlem-shake',
    name: 'Harlem Shake',
    tier: 'legendary',
    category: 'music',
    ...harlemShakeScene,
  },
  {
    id: 'stonks',
    name: 'Stonks',
    tier: 'common',
    category: 'memes',
    ...stonksScene,
  },

  // The sections above predate `category`, which is now a field on every entry — these
  // comments are just reading aids. Everything below is built on the newer primitives.

  // Coding & dev

  {
    id: 'merge-conflict',
    name: 'Merge Conflict',
    tier: 'common',
    category: 'coding',
    ...mergeConflictScene,
  },
  {
    id: 'ci-pipeline',
    name: 'Pipeline Green',
    tier: 'uncommon',
    category: 'coding',
    ...ciPipelineScene,
  },

  // Retro arcade

  {
    id: 'space-invaders',
    name: 'One More Thing',
    tier: 'uncommon',
    category: 'retro',
    ...spaceInvadersScene,
  },

  // Music & hype

  {
    id: 'guitar-solo',
    name: 'Guitar Solo',
    tier: 'uncommon',
    category: 'music',
    ...guitarSoloScene,
  },

  // Sports & victory

  {
    id: 'goooooal',
    name: 'Goooooal!',
    tier: 'uncommon',
    category: 'sports',
    ...goooooalScene,
  },

  // Cosmic & absurd

  {
    id: 'warp-speed',
    name: 'Warp Speed',
    tier: 'uncommon',
    category: 'cosmic',
    ...warpSpeedScene,
  },
  {
    id: 'ufo-flyby',
    name: 'UFO Flyby',
    tier: 'uncommon',
    category: 'cosmic',
    ...ufoFlybyScene,
  },

  // Lights & chaos

  {
    id: 'blackout',
    name: 'You Shall Not Pass',
    tier: 'legendary',
    category: 'lights',
    ...blackoutScene,
  },
  {
    id: 'laser-grid',
    name: 'The Heist',
    tier: 'common',
    category: 'lights',
    ...laserGridScene,
  },
  {
    id: 'strobe-floor',
    name: 'Dance Machine',
    tier: 'common',
    category: 'lights',
    ...strobeFloorScene,
  },
  {
    id: 'power-surge',
    name: 'Root Cause: Cat',
    tier: 'rare',
    category: 'lights',
    ...surge,
  },
  {
    id: 'rm-rf',
    name: 'rm -rf /',
    tier: 'rare',
    category: 'coding',
    ...rmrf,
  },
  {
    id: 'vim-exit',
    name: 'Escaped Vim',
    tier: 'epic',
    category: 'coding',
    ...vim,
  },
  {
    id: 'friday-deploy',
    name: 'The Magic Word',
    tier: 'legendary',
    category: 'coding',
    ...fridayDeployScene,
  },
  {
    id: 'pacman-chomp',
    name: 'Pac-Man Chomp',
    tier: 'common',
    category: 'retro',
    ...pacmanChompScene,
  },
  {
    id: 'konami-code',
    name: 'Konami Code',
    tier: 'common',
    category: 'retro',
    ...konamiCodeScene,
  },
  {
    id: 'coin-rush',
    name: 'Coin Rush',
    tier: 'common',
    category: 'retro',
    ...coinRushScene,
  },
  {
    id: 'extra-life',
    name: 'Extra Life',
    tier: 'uncommon',
    category: 'retro',
    ...extraLifeScene,
  },
  {
    id: 'final-boss',
    name: 'Final Boss Defeated',
    tier: 'legendary',
    category: 'retro',
    ...finalBossScene,
  },
  {
    id: 'achievement-unlocked',
    name: 'Achievement Unlocked',
    tier: 'common',
    category: 'gaming',
    ...achievementUnlockedScene,
  },
  {
    id: 'respawn',
    name: 'Respawn',
    tier: 'common',
    category: 'gaming',
    ...respawnScene,
  },
  {
    id: 'critical-hit',
    name: 'Critical Hit',
    tier: 'common',
    category: 'gaming',
    ...criticalHitScene,
  },
  {
    id: 'loot-crate',
    name: 'Loot Crate',
    tier: 'uncommon',
    category: 'gaming',
    ...lootCrateScene,
  },
  {
    id: 'skill-unlock',
    name: 'Skill Unlocked',
    tier: 'rare',
    category: 'gaming',
    ...skill,
  },
  {
    id: 'platinum-trophy',
    name: 'Finish It!',
    tier: 'legendary',
    category: 'gaming',
    ...platinumTrophyScene,
  },
  {
    id: 'dramatic-zoom',
    name: 'Dramatic Zoom',
    tier: 'common',
    category: 'screen',
    ...dramaticZoomScene,
  },
  {
    id: 'wilhelm-scream',
    name: 'Wilhelm Scream',
    tier: 'common',
    category: 'screen',
    ...wilhelmScreamScene,
  },
  {
    id: 'end-credits',
    name: 'End Credits',
    tier: 'rare',
    category: 'screen',
    ...credits,
  },
  {
    id: 'slow-mo-walk',
    name: 'Cool Chairs',
    tier: 'common',
    category: 'screen',
    ...slowMoWalkScene,
  },
  {
    id: 'dj-scratch',
    name: 'Record Scratch',
    tier: 'common',
    category: 'music',
    ...djScratchScene,
  },
  {
    id: 'more-cowbell',
    name: 'More Cowbell',
    tier: 'uncommon',
    category: 'music',
    ...moreCowbellScene,
  },
  {
    id: 'choir-of-angels',
    name: 'Choir of Angels',
    tier: 'rare',
    category: 'music',
    ...choir,
  },
  {
    id: 'bass-drop',
    name: 'Bass Drop',
    tier: 'epic',
    category: 'music',
    ...bassDropScene,
  },
  {
    id: 'hole-in-one',
    name: 'Hole in One',
    tier: 'common',
    category: 'sports',
    ...holeInOneScene,
  },
  {
    id: 'photo-finish',
    name: 'Photo Finish',
    tier: 'common',
    category: 'sports',
    ...photoFinishScene,
  },
  {
    id: 'the-wave',
    name: 'The Wave',
    tier: 'common',
    category: 'sports',
    ...theWaveScene,
  },
  {
    id: 'checkered-flag',
    name: 'Checkered Flag',
    tier: 'uncommon',
    category: 'sports',
    ...checkeredFlagScene,
  },
  {
    id: 'slam-dunk',
    name: 'Nothing But .NET',
    tier: 'uncommon',
    category: 'sports',
    ...slamDunkScene,
  },
  {
    id: 'knockout',
    name: 'Knockout',
    tier: 'rare',
    category: 'sports',
    ...knockout,
  },
  {
    id: 'podium',
    name: 'Podium',
    tier: 'rare',
    category: 'sports',
    ...podium,
  },
  {
    id: 'trophy-lift',
    name: 'Trophy Lift',
    tier: 'epic',
    category: 'sports',
    ...trophy,
  },
  {
    id: 'championship-parade',
    name: 'Eye of the Kitten',
    tier: 'legendary',
    category: 'sports',
    duration: 9000,
    assets: ['/images/boxing-cats.webp', '/images/champion-cat.webp', '/sounds/rocky-theme.mp3', '/sounds/crowd-roar.mp3'],
    run(container, { winner } = {}) {
      // A training montage starring two cats filmed boxing by Edison's studio in 1894. The cuts
      // are timed to the music: two under the opening fanfare, two once the beat comes in at
      // 3180, and the freeze-frame four beats later. The clip is cut to the same times.
      const FREEZE = 5600
      cinema(container, { src: '/images/boxing-cats.webp', duration: FREEZE + 150 })
      playSample('/sounds/rocky-theme.mp3')
      ;[
        [0, 1590, 'WAKE UP. STAND UP.'],
        [1590, 1590, 'JAB THE BACKLOG'],
        [3180, 1210, 'DUCK THE MEETINGS'],
        [4390, 1210, 'KNOCK OUT THE BLOCKERS'],
      ].forEach(([at, length, text]) =>
        later(() => {
          textPop(container, { text, color: '#ffd166', duration: length - 40, top: '86%', maxFontSize: 110 })
          screenShake(container, { duration: 160 })
        }, at),
      )
      later(() => {
        championFreeze(container, { src: '/images/champion-cat.webp', name: winner ?? 'THE CHAMP', duration: 9000 - FREEZE })
        flash(container, { color: '#ffffff', duration: 200 })
        screenShake(container, { duration: 400 })
        playSample('/sounds/crowd-roar.mp3', { volume: 0.4, maxDuration: 3000 })
        confettiBurst({ colors: ['#ffd166', '#ffffff', '#ff5d8f'], particleCount: 260, origin: { x: 0.5, y: 0.3 } })
      }, FREEZE)
    },
  },
  {
    id: 'teleport',
    name: 'Teleport',
    tier: 'common',
    category: 'cosmic',
    ...teleportScene,
  },
  {
    id: 'rubber-chicken',
    name: 'Rubber Chicken',
    tier: 'common',
    category: 'cosmic',
    ...rubberChickenScene,
  },
  {
    id: 'mystery-box',
    name: 'Mystery Box',
    tier: 'common',
    category: 'cosmic',
    ...mysteryBoxScene,
  },
  {
    id: 'portal',
    name: 'Portal',
    tier: 'uncommon',
    category: 'cosmic',
    ...portalScene,
  },
  {
    id: 'alien-abduction',
    name: 'Alien Abduction',
    tier: 'rare',
    category: 'cosmic',
    ...abduction,
  },
  {
    id: 'time-warp',
    name: 'Time Warp',
    tier: 'rare',
    category: 'cosmic',
    ...timewarp,
  },
  {
    id: 'black-hole',
    name: 'Black Hole',
    tier: 'epic',
    category: 'cosmic',
    duration: 6400,
    assets: ['/images/black-hole.webp', '/sounds/black-hole.mp3'],
    run(container, { winner } = {}) {
      // NASA's black hole visualization, over the sound NASA made from the real one in the
      // Perseus galaxy cluster.
      eventHorizon(container, { src: '/images/black-hole.webp', name: winner ?? 'YOU', duration: 6400 })
      playSample('/sounds/black-hole.mp3')
      playRumble(3)
      later(() => playRiser(1.1), 2900)
      later(() => {
        flash(container, { color: '#ffe9c9', duration: 260 })
        screenShake(container, { duration: 600 })
        playThump()
        playFanfare()
      }, 4000)
    },
  },
  {
    id: 'cosmic-ascension',
    name: 'We Have Liftoff',
    tier: 'legendary',
    category: 'cosmic',
    ...cosmicAscensionScene,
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
