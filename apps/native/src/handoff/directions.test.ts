import { describe, expect, it } from 'vitest'
import { directionsUrl } from './directions'

const SPOT = { lat: 57.005, long: 14.85 }

describe('directionsUrl', () => {
  it('opens Apple Maps with directions to the spot on iOS', () => {
    expect(directionsUrl('ios', SPOT)).toBe('https://maps.apple.com/?daddr=57.005,14.85&dirflg=d')
  })

  it('hands Android a geo address with a pin at the spot, for any map app', () => {
    expect(directionsUrl('android', SPOT)).toBe('geo:0,0?q=57.005,14.85')
  })

  it('keeps a negative coordinate', () => {
    expect(directionsUrl('android', { lat: -33.9, long: -70.6 })).toBe('geo:0,0?q=-33.9,-70.6')
  })
})
