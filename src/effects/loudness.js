// How loud each clip measures: the RMS of the louder half of its audible 100ms windows.
// The clips came from all over and the loudest was about 35 times the level of the
// quietest, so some were inaudible and others made people jump. playSample() uses these
// to bring them to one level. A new clip needs an entry here; a test checks for it.
export const LOUDNESS = {
  'choir-aah': 0.224,
  'black-hole': 0.216,
  'magic-word': 0.277,
  'you-shall-not-pass': 0.354,
  'rocky-theme': 0.187,
  'finish-it-fight': 0.280,
  'finish-it-voice': 0.279,
  'flawless-voice': 0.308,
  'wizard-bridge': 0.267,
  '1-1985-back-to-the-future': 0.096,
  '8bit-boss-victory': 0.049,
  applause: 0.14,
  'arcade-insert-coin': 0.025,
  'bass-drop': 0.753,
  'boxing-bell-count': 0.158,
  'bully-maguire-theme': 0.046,
  cowbell: 0.147,
  'crowd-roar': 0.182,
  daymanvsnightman: 0.079,
  'drop-mic': 0.073,
  'drum-roll': 0.133,
  'everybody-dance': 0.067,
  'f1-engine-pass': 0.212,
  fine: 0.057,
  'fireworks-finale': 0.19,
  'flava-flav-yeah-boy': 0.113,
  'golf-applause': 0.021,
  goooooaall: 0.128,
  'gotta-have-more-cowbell': 0.125,
  'guitar-shred': 0.108,
  hadouken: 0.201,
  'hole-in-one-wii-sports': 0.189,
  'i-am-vengeance': 0.205,
  'i-caught-you': 0.167,
  'lightsaber-duel': 0.379,
  'mario-1-up': 0.294,
  'matrix-ringtone': 0.312,
  'matt-berry-mind-magic': 0.073,
  'nerd-emoji-sound': 0.18,
  'net-swish-glass': 0.48,
  nooo: 0.512,
  'nyan-cat': 0.462,
  'obi-wan-hello-there': 0.053,
  'olympic-fanfare': 0.199,
  'record-scratch': 0.095,
  rickroll: 0.139,
  'sans-in-doge-mode': 0.073,
  'shuttle-liftoff': 0.216,
  'sonic-ring': 0.388,
  'space-invaders-march': 0.232,
  'stadium-parade-brass': 0.07,
  'stranger-things-5-end-credits-netflix-3': 0.094,
  'success-kid-sting': 0.106,
  'the-harlem-shake': 0.31,
  'tink-ability-laser': 0.413,
  'wilhelm-scream': 0.22,
}

// For a clip the team added, which nobody has measured: works out the same figure in the
// browser, once per clip.
const measured = new Map()
export function measureGain(url, ctx) {
  if (!measured.has(url)) {
    measured.set(
      url,
      fetch(url)
        .then((response) => response.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => {
          const samples = buffer.getChannelData(0)
          const size = Math.floor(buffer.sampleRate / 10)
          const windows = []
          for (let i = 0; i + size <= samples.length; i += size) {
            let sum = 0
            for (let k = i; k < i + size; k++) sum += samples[k] ** 2
            windows.push(sum / size)
          }
          const audible = windows.filter((power) => power > 0.003 ** 2).sort((a, b) => b - a)
          const louder = audible.slice(0, Math.ceil(audible.length / 2))
          if (!louder.length) return 1
          return Math.min(MAX_GAIN, TARGET_LOUDNESS / Math.sqrt(louder.reduce((a, b) => a + b, 0) / louder.length))
        })
        .catch(() => 1),
    )
  }
  return measured.get(url)
}

export const TARGET_LOUDNESS = 0.17
// Quiet clips are mostly quiet because they are poor recordings, and boosting one all the
// way would bring its hiss up too.
const MAX_GAIN = 4

export function gainFor(url) {
  const level = LOUDNESS[url.replace(/^.*\//, '').replace(/\.mp3$/, '')]
  return level ? Math.min(MAX_GAIN, TARGET_LOUDNESS / level) : undefined
}
