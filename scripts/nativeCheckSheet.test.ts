import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
// @ts-expect-error: a plain script, no types
import { sheet, VARIANTS } from '../apps/native/scripts/check-sheet.mjs'

const RED = { b: 0, g: 0, r: 255 }
const BLUE = { b: 255, g: 0, r: 0 }

/** A picture whose upper half is red and whose lower half is blue. */
const picture = async (width: number, height: number) =>
  sharp({ create: { background: BLUE, channels: 3, height, width } })
    .composite([{ input: { create: { background: RED, channels: 3, height: height / 2, width } }, left: 0, top: 0 }])
    .png()
    .toBuffer()

describe('VARIANTS', () => {
  it('changes the language least often, then the orientation, then the appearance', () => {
    expect(VARIANTS.map((v: Record<string, string>) => `${v.language} ${v.orientation} ${v.appearance}`)).toEqual([
      'en portrait light',
      'en portrait dark',
      'en landscape light',
      'en landscape dark',
      'de portrait light',
      'de portrait dark',
      'de landscape light',
      'de landscape dark',
    ])
  })
})

describe('sheet', () => {
  it('puts each picture in its row and column, labelled, portrait ones cropped', async () => {
    const pictures = []
    for (const platform of ['iPhone', 'Android'])
      for (const variant of VARIANTS)
        pictures.push({
          ...variant,
          image: await (variant.orientation === 'portrait' ? picture(400, 800) : picture(800, 400)),
          note: platform === 'Android' && variant.appearance === 'dark' ? 'UNCHANGED' : '',
          platform,
        })

    const { image, tiles } = await sheet(pictures, 0.5)
    const { data, info } = await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const at = (x: number, y: number) => {
      const i = (Math.round(y) * info.width + Math.round(x)) * info.channels
      return { b: data[i + 2], g: data[i + 1], r: data[i] }
    }

    expect(info.width).toBeLessThanOrEqual(2000)
    expect(tiles).toHaveLength(16)
    expect(tiles[0].label).toBe('iPhone en portrait light')
    expect(tiles[13].label).toBe('Android de portrait dark UNCHANGED')
    // Four to a row, left to right, and each row below the one before.
    expect(new Set(tiles.map((t: { top: number }) => t.top)).size).toBe(4)
    expect(tiles[3].left).toBeGreaterThan(tiles[2].left)
    expect(tiles[4].left).toBe(tiles[0].left)
    expect(tiles[4].top).toBeGreaterThan(tiles[0].top + tiles[0].height)

    for (const [i, t] of tiles.entries()) {
      const portrait = i % 4 < 2
      expect(at(t.left + t.width / 2, t.top + 5)).toEqual(RED)
      // Cropped to its upper half, a portrait tile is red to its end.
      expect(at(t.left + t.width / 2, t.top + t.height - 5)).toEqual(portrait ? RED : BLUE)
      const strip = await sharp(image)
        .extract({ height: 24, left: t.left, top: t.top - 26, width: t.width })
        .stats()
      expect(strip.channels[0].max - strip.channels[0].min).toBeGreaterThan(100)
    }
    // Drawing the pictures takes over 4 seconds on a CI machine.
  }, 30_000)
})
