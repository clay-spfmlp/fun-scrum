import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { gainFor, LOUDNESS, TARGET_LOUDNESS } from '../src/effects/loudness'
import { CATEGORY_IDS, CATEGORY_SIZE, TIERS, TIER_SLOTS } from '../src/tiers'

// Analysed as source text rather than imported: the registry pulls in canvas-confetti
// and a CSS file, and none of that is needed to check the things that actually rot.
const source = readFileSync(new URL('../src/effects/registry.js', import.meta.url), 'utf8')

const ASSET_PATTERN = /'(\/(?:images|sounds)\/[^']+)'/g

function celebrationBlocks() {
  const blocks = []
  const lines = source.split(/\r?\n/)

  lines.forEach((line, i) => {
    const id = /^ {4}id: '([^']+)',$/.exec(line)
    if (!id) return
    let end = i
    while (end < lines.length && lines[end] !== '  },') end++
    blocks.push({ id: id[1], lines: lines.slice(i, end + 1) })
  })

  return blocks
}

// Reads a single-quoted scalar field off a parsed block. Same text-analysis approach as
// the rest of this file — the registry can't be imported, so its metadata is read back
// out of the source.
function metaOf(block) {
  const read = (field) => {
    const line = block.lines.find((l) => l.startsWith(`    ${field}: '`))
    return line ? /'([^']+)'/.exec(line)[1] : null
  }

  return { tier: read('tier'), category: read('category') }
}

const blocks = celebrationBlocks()

describe('celebration registry', () => {
  it('parses every celebration', () => {
    expect(blocks.length).toBeGreaterThan(40)
  })

  it('has no duplicate ids', () => {
    const ids = blocks.map((b) => b.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(blocks.map((b) => [b.id, b]))('%s declares every asset its run() loads', (_id, block) => {
    const assetsLine = block.lines.find((l) => l.trimStart().startsWith('assets:')) ?? ''
    const declared = new Set([...assetsLine.matchAll(ASSET_PATTERN)].map((m) => m[1]))

    const used = new Set(
      [...block.lines.filter((l) => l !== assetsLine).join('\n').matchAll(ASSET_PATTERN)].map((m) => m[1]),
    )

    // Preloading reads the `assets` list, so anything run() loads must appear there
    // or it silently goes back to being fetched cold at reveal time.
    expect([...used].filter((src) => !declared.has(src))).toEqual([])
  })

  it.each(blocks.map((b) => [b.id, b]))('%s references only assets that exist on disk', (_id, block) => {
    const used = [...block.lines.join('\n').matchAll(ASSET_PATTERN)].map((m) => m[1])
    const missing = used.filter((src) => !existsSync(new URL(`../public${src}`, import.meta.url)))
    expect(missing).toEqual([])
  })

  it.each(blocks.map((b) => [b.id, b]))('%s declares a known tier and category', (_id, block) => {
    const { tier, category } = metaOf(block)

    expect(Object.keys(TIERS)).toContain(tier)
    expect(CATEGORY_IDS).toContain(category)
  })

  // playSample's maxDuration is in milliseconds, but every synth helper in sound.js takes
  // seconds — so writing `maxDuration: 2.4` reads fine and silently pauses the clip after
  // 2.4ms. This caught 15 celebrations whose audio never played. Nothing legitimate needs
  // a cap under 50ms, so that's the tripwire.
  it('passes maxDuration to playSample in milliseconds, not seconds', () => {
    const suspicious = [...source.matchAll(/maxDuration: (\d+(?:\.\d+)?)/g)]
      .map((match) => Number(match[1]))
      .filter((value) => value < 50)

    expect(suspicious).toEqual([])
  })

  // Without a measurement a clip plays at whatever level it was recorded, which is how one
  // ended up 35 times louder than another.
  const sceneFiles = ['legendary', 'epic', 'rare', 'uncommon', 'common'].flatMap((dir) =>
    readdirSync(new URL(`../src/effects/${dir}/`, import.meta.url)).map((file) => [dir, file.replace('.js', '')]),
  )
  it.each(sceneFiles)('%s/%s declares exactly the assets it loads', async (dir, file) => {
    const { assets } = await import(`../src/effects/${dir}/${file}.js`)
    const code = readFileSync(new URL(`../src/effects/${dir}/${file}.js`, import.meta.url), 'utf8')
    const used = [...code.matchAll(ASSET_PATTERN)].map((m) => m[1])
    expect([...assets].sort()).toEqual([...new Set(used)].sort())
    for (const asset of assets) expect(existsSync(new URL(`../public${asset}`, import.meta.url)), asset).toBe(true)
  })

  it('has a loudness measurement for every sound file, and levels them with it', () => {
    const files = readdirSync(new URL('../public/sounds', import.meta.url)).map((f) => f.replace(/\.mp3$/, ''))
    expect(Object.keys(LOUDNESS).sort()).toEqual(files.sort())
    expect(gainFor('/sounds/nooo.mp3') * LOUDNESS.nooo).toBeCloseTo(TARGET_LOUDNESS)
  })

  // The board is a 10x10 grid and every category holds the same tier spread, which is
  // what keeps them all equally hard to clear — and is why the clear bonus can be a flat
  // number instead of tuned per category.
  it('gives every category exactly the same tier spread', () => {
    const counts = {}

    blocks.forEach((block) => {
      const { tier, category } = metaOf(block)
      counts[category] ??= {}
      counts[category][tier] = (counts[category][tier] ?? 0) + 1
    })

    expect(Object.keys(counts).sort()).toEqual([...CATEGORY_IDS].sort())

    Object.entries(counts).forEach(([category, byTier]) => {
      Object.entries(TIER_SLOTS).forEach(([tier, slots]) => {
        expect(byTier[tier] ?? 0, `${category} should have ${slots} ${tier}`).toBe(slots)
      })

      const total = Object.values(byTier).reduce((sum, n) => sum + n, 0)
      expect(total, `${category} should have ${CATEGORY_SIZE} celebrations`).toBe(CATEGORY_SIZE)
    })
  })
})
