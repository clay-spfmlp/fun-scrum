// Clips the team can add themselves. Save a file in asset-originals under one of these names
// and it takes over from the stand-in that ships with the app; no code to change.
//
//   finish-him          Finish It!, as the fight starts
//   flawless-victory    Finish It!, after the punch
//
// Only these names are looked for, because the build copies whatever this matches.
const sounds = import.meta.glob(
  '../../asset-originals/{finish-him,flawless-victory}.{mp3,wav,ogg,m4a}',
  { eager: true, query: '?url', import: 'default' },
)
export function ownSound(name) {
  const path = Object.keys(sounds).find((p) => p.split('/').pop().startsWith(`${name}.`))
  return path ? sounds[path] : undefined
}
