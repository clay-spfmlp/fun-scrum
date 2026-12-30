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

## How it works

State lives in `localStorage` — there's no backend. The roster is a list of
`{ id, name }` entries and `picked` holds the ids that have already gone this round, so
two people with the same name are distinct and renaming someone doesn't lose their turn.

A spin picks the winner *first*, then computes a rotation that lands that segment under
the pointer (`src/wheelMath.js`). The celebration is also chosen at spin start rather
than on landing, which gives its gif and audio the full 3.4s spin to preload.

### Effects

Three layers, in dependency order:

- **`effects/runtime.js`** — tracked timers, spawned nodes, audio registry, and
  `stopAll()`. Celebrations are fire-and-forget cascades, so everything they schedule
  goes through here and gets cancelled when the overlay closes.
- **`effects/primitives.js`** — reusable visual building blocks (confetti, particle
  bursts, matrix rain, flashes, image reveals).
- **`effects/sound.js`** — Web Audio synth helpers plus `playSample()` for the mp3 clips.
- **`effects/registry.js`** — the ~50 celebrations, each composed from the above.

Open `/effects-test.html` in dev to trigger any celebration on demand without spinning.

### Adding a celebration

Add an entry to `CELEBRATIONS` in `effects/registry.js`:

```js
{
  id: 'kebab-case-id',
  name: 'Display Name',
  assets: ['/images/thing.gif'],   // required if run() loads any file
  run(container) {
    popImage(container, { src: '/images/thing.gif' })
    playSample('/sounds/thing.mp3')
  },
}
```

Use `later()` / `repeat()` from `runtime.js` instead of `setTimeout` / `setInterval`, or
your effect will keep running after the overlay is dismissed. The `assets` list drives
preloading; a test fails if it doesn't match the paths `run()` actually references.

## Accessibility

Worth keeping in mind when adding effects, since this app tends to get projected in
front of a room:

- `flash()` is rate-limited to three flashes per second (WCAG 2.3.1 — above that,
  full-screen flashing is a photosensitive-seizure risk) and is skipped entirely under
  `prefers-reduced-motion`, as is `screenShake()`.
- The winner overlay is a real modal: focus moves to **Next**, Escape dismisses, and the
  winner is announced in a live region.
- Sound can be muted, and the preference persists.

## Note on assets

`public/images` and `public/sounds` contain third-party meme gifs and audio clips that
are not licensed for redistribution. Fine for an internal team tool; worth replacing
before making this public.
