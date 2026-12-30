# 🎡 Stand-up Wheel

A spinning wheel that picks who talks next in stand-up, and celebrates them with a
randomly chosen effect — confetti, meme gifs, 8-bit stings, pop-culture riffs. Part of
the point is not knowing which one you'll get.

```bash
npm install
npm run dev
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server. Also serves `/effects-test.html`. |
| `npm run build` | Production build (the effects test page is excluded). |
| `npm test` | Vitest run. |
| `npm run lint` | Oxlint. |

## Hosting

Every merge into `main` is tested and published to GitHub Pages, at
https://clay-spfmlp.github.io/fun-scrum/ (`.github/workflows/pages.yml`). The site lives under
`/fun-scrum/` there, so that build uses `--base=/fun-scrum/`, and a small plugin in
`vite.config.js` moves the `/images/…` and `/sounds/…` addresses in our code along with it.
If the repo is renamed, change the base to match.

## How it works

State lives in `localStorage` in one browser, so the same person should share their screen
each time. There's no backend. The roster is a list of `{ id, name }` entries, and
everything else refers to people by id, so two people with the same name are distinct and
renaming someone doesn't lose their turn.

`src/round.js` holds one day's stand-up: who is done, away or going later, and the turn in
progress. A new round starts by itself each day. Points are only saved when a turn starts,
so someone who is skipped or not here gets none. Every change goes through `commit()` in
`App.jsx`, which is what makes Undo work.

A spin picks the winner *first*, then computes a rotation that lands that segment under
the pointer (`src/wheelMath.js`). The celebration is also chosen at spin start rather
than on landing, which gives its gif and audio the full 3.4s spin to preload.

### Scoring

Points are for laughs. A celebration is worth 1 to 12 by rarity, plus 1 if nobody has found
it this sprint. Finishing inside the time limit is worth 5. When a category is completed,
everyone gets 2 for each celebration they found in it, and whoever finished it gets 5 more.
The numbers are in `src/tiers.js`. **New Sprint**, under Scores, saves a recap and resets.

### Effects

The layers, in dependency order:

- **`effects/runtime.js`** — tracked timers, spawned nodes, audio registry, and
  `stopAll()`. Celebrations are fire-and-forget cascades, so everything they schedule
  goes through here and gets cancelled when the overlay closes.
- **`effects/primitives.js`** — reusable visual building blocks (confetti, particle
  bursts, flashes, big lettering).
- **`effects/sound.js`** — Web Audio synth helpers plus `playSample()` for the mp3 clips.
- **`effects/registry.js`** — the 100 celebrations, each composed from the above.
- **`effects/common/`, `uncommon/`, `rare/`, `epic/`, `legendary/`** — one file for each bigger scene,
  exporting `duration`, `assets`, `stage` and `run()`, spread into its registry entry.

Open `/effects-test.html` in dev to trigger any celebration on demand without spinning.

### Adding a celebration

Make a file for it in its tier's folder, such as `effects/common/thing.js`:

```js
export const duration = 2800
export const assets = ['/images/thing.webp']   // every picture and sound the file uses
export const stage = '#123'                    // the background behind it
export function run(container, { winner } = {}) {
  textPop(container, { text: winner, duration })
  playSample('/sounds/thing.mp3')
}
```

Then import it in `effects/registry.js` and add an entry to `CELEBRATIONS` with an `id`, `name`,
`tier` and `category`, spreading the module in: `...thing`.

Use `later()` / `repeat()` from `runtime.js` instead of `setTimeout` / `setInterval`, or
your effect will keep running after the overlay is dismissed. The `assets` list drives
preloading; a test fails if it doesn't match the paths `run()` actually references.

## Installing behind a company registry

`package-lock.json` points at the public npm registry. With a `registry=` line in your
`.npmrc`, npm fetches the same packages from that registry instead, with no change here.

## Accessibility

Worth keeping in mind when adding effects, since this app tends to get projected in
front of a room:

- `flash()` is rate-limited to three flashes per second (WCAG 2.3.1 — above that,
  full-screen flashing is a photosensitive-seizure risk) and is skipped entirely under
  `prefers-reduced-motion`, as is `screenShake()`.
- The winner overlay is a real modal: focus moves to **Start turn**, Escape skips the
  animation, and the winner is announced in a live region.
- Sound can be muted, and the preference persists.

## Note on assets

The shuttle launch clip and its sound (`shuttle-liftoff`) are NASA footage of STS-121, which is free
to use. The drawn Legendary scenes in `src/effects/scenes.js` are original.

Eye of the Kitten uses "The Boxing Cats (Prof. Welton's)" (Edison, 1894), from the Library of
Congress and in the public domain.

The black hole is NASA's Goddard Space Flight Center / Jeremy Schnittman, with sound from
NASA/CXC's Perseus sonification. The bass was painted by Duane Raver for the U.S. Fish and
Wildlife Service and is in the public domain.

To use your own clip in a Legendary, save it in `asset-originals` under one of the names listed in
`src/effects/clips.js`, such as `finish-him.mp3`. It replaces the stand-in without a code change.

`public/images` and `public/sounds` contain third-party meme gifs and audio clips that
are not licensed for redistribution. Fine for an internal team tool; worth replacing
before making this public.
