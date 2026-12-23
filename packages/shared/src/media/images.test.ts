import { describe, expect, it } from 'vitest'
import { DERIVATIVE_SIZES, imageSrc } from './images'

describe('imageSrc', () => {
  it('normalises the leading slash exactly once', () => {
    expect(imageSrc('/topos/138.jpg', 256)).toBe('/image/topos/138.jpg?w=256')
    expect(imageSrc('topos/138.jpg', 256)).toBe('/image/topos/138.jpg?w=256')
    expect(imageSrc('///topos/138.jpg', 256)).toBe('/image/topos/138.jpg?w=256')
  })

  it('asks for the untouched original when no size is given', () => {
    expect(imageSrc('/topos/138.jpg')).toBe('/image/topos/138.jpg')
  })

  it('only ever emits a width that has a derivative behind it', () => {
    // If DerivativeSize ever widens to `number`, the next line stops erroring and the typecheck fails.
    // @ts-expect-error -- 512 is not a DerivativeSize
    expect(imageSrc('/topos/138.jpg', 512)).toBe('/image/topos/138.jpg?w=512')
    for (const size of DERIVATIVE_SIZES) {
      expect(imageSrc('/topos/138.jpg', size)).toBe(`/image/topos/138.jpg?w=${size}`)
    }
  })
})
