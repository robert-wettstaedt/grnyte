// Moves an exported region to a made-up place for the marker spike: turned by a random angle, perhaps mirrored,
// renamed and renumbered. On the map every distance stays as it was, because the move happens in map coordinates.
// Usage: node scripts/scramble-region.mjs <export.json>    Self-check: node scripts/scramble-region.mjs --check
import assert from 'node:assert/strict'
import { randomInt } from 'node:crypto'
import { readFileSync, utimesSync, writeFileSync } from 'node:fs'

const PLACE = [9.95, 50.5]
const random = () => randomInt(2 ** 40) / 2 ** 40

const project = ([lon, lat]) => [(lon * Math.PI) / 180, Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))]
const unproject = ([x, y]) => [(x * 180) / Math.PI, (360 / Math.PI) * Math.atan(Math.exp(y)) - 90]

/** Same word lengths, so names take as much room on the map as the real ones. */
const rename = (name) => {
  const letters = 'lorem ipsum dolor amet elit sed tempor magna aliqua enim minim veniam nostrud'.replaceAll(' ', '')
  let at = randomInt(letters.length)
  const word = name.replace(/[\p{L}\p{N}]/gu, () => letters[at++ % letters.length])
  return word.replace(/(^|\s)\p{L}/gu, (start) => start.toUpperCase())
}

export function scramble({ areas, blocks, parking }) {
  const all = [...blocks, ...parking].map((item) => project(item.at))
  const middle = [0, 1].map((axis) => all.reduce((sum, p) => sum + p[axis], 0) / all.length)
  const target = project(PLACE)
  const angle = random() * 2 * Math.PI
  const mirror = randomInt(2) ? -1 : 1
  const move = (at) => {
    const [x, y] = project(at).map((value, axis) => value - middle[axis])
    return unproject([
      target[0] + mirror * (x * Math.cos(angle) - y * Math.sin(angle)),
      target[1] + x * Math.sin(angle) + y * Math.cos(angle),
    ])
  }
  const areaIds = new Map(areas.map((area, i) => [area.id, i + 1]))
  // Listed field by field, so nothing else in the export can slip through.
  return {
    areas: areas.map((a) => ({
      id: areaIds.get(a.id),
      name: rename(a.name),
      type: a.type === 'sector' ? 'sector' : 'area',
      parent: areaIds.get(a.parent) ?? null,
      ...(a.type === 'sector' && { grades: a.grades }),
    })),
    blocks: blocks.map((b, i) => ({
      id: 1001 + i,
      area: areaIds.get(b.area),
      name: rename(b.name),
      at: move(b.at),
      routes: b.routes,
      estimated: b.estimated === true,
    })),
    parking: parking.map((p, i) => ({ id: 1 + i, at: move(p.at) })),
  }
}

function check() {
  const input = {
    areas: [
      { id: 71, name: 'Secret Wood', type: 'area', parent: 5, note: 'leak' },
      { id: 72, name: 'Secret Wall', type: 'sector', parent: 71, grades: { 3: 2 } },
    ],
    blocks: [
      { id: 81, area: 72, name: 'Block Ä 1', at: [8.1, 47.3], routes: 2 },
      { id: 82, area: 72, name: 'Two', at: [8.102, 47.301], routes: 0, estimated: true },
      { id: 83, area: 72, name: 'Three', at: [8.099, 47.304], routes: 4 },
    ],
    parking: [{ id: 91, at: [8.1005, 47.2995] }],
  }
  const points = (region) => [...region.blocks, ...region.parking].map((item) => project(item.at))
  const gaps = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))
  for (let run = 0; run < 50; run++) {
    const output = scramble(input)
    gaps(points(output)).forEach((gap, i) => assert.ok(Math.abs(gap / gaps(points(input))[i] - 1) < 1e-6))
    for (const { at } of [...output.blocks, ...output.parking])
      assert.ok(Math.hypot(at[0] - PLACE[0], at[1] - PLACE[1]) < 0.02)
    assert.doesNotMatch(JSON.stringify(output), /Secret|Block|leak|"id":(7|8|9)\d,/)
    assert.equal(output.areas[1].parent, output.areas[0].id)
    assert.equal(output.areas[0].parent, null)
    assert.deepEqual(output.blocks.map((b) => b.name.length), input.blocks.map((b) => b.name.length))
  }
  console.log('self-check passed')
}

const [source] = process.argv.slice(2)
if (source === '--check') check()
else if (!source) {
  console.error('Usage: node scripts/scramble-region.mjs <export.json>')
  process.exit(1)
} else {
  const output = scramble(JSON.parse(readFileSync(source, 'utf8')))
  writeFileSync(new URL('../src/shell/mapProbe/region.local.json', import.meta.url), JSON.stringify(output, null, 2))
  // Metro remembers that the file was missing until the module that loads it changes.
  utimesSync(new URL('../src/shell/mapProbe/shapes.ts', import.meta.url), new Date(), new Date())
  const counts = ['areas', 'blocks', 'parking'].map((key) => `${output[key].length} ${key}`)
  console.log(`Wrote src/shell/mapProbe/region.local.json: ${counts.join(', ')}`)
}
