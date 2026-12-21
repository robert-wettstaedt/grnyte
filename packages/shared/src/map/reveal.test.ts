import { reveal, type Box } from '#map/reveal'
import { describe, expect, it } from 'vitest'

describe('reveal', () => {
  // A 400 by 800 map whose lower half is under a sheet.
  const free: Box = [0, 0, 400, 400]
  const centre: [number, number] = [200, 400]

  it('leaves the camera alone when nothing covers the box', () => {
    expect(reveal([100, 100, 140, 140], free, centre)).toEqual({ scale: 1, shift: [0, 0] })
    expect(reveal([0, 360, 40, 400], free, centre)).toEqual({ scale: 1, shift: [0, 0] })
  })

  it('slides a covered marker up just clear of the sheet, without zooming', () => {
    expect(reveal([100, 600, 140, 640], free, centre)).toEqual({ scale: 1, shift: [0, -240] })
  })

  it('slides in from the other edges', () => {
    expect(reveal([-10, -20, 30, 20], free, centre)).toEqual({ scale: 1, shift: [10, 20] })
    expect(reveal([380, 100, 420, 140], free, centre)).toEqual({ scale: 1, shift: [-20, 0] })
  })

  it('zooms out only as far as a box that is too large needs, then fits it exactly', () => {
    // 800 tall into 400: half size around the centre gives 200 to 600, so it moves up by 200.
    expect(reveal([150, 0, 250, 800], free, centre)).toEqual({ scale: 0.5, shift: [0, -200] })
    // 800 wide into 400: half size gives 0 to 400 across, and 250 to 300 down, which is already clear.
    expect(reveal([-200, 100, 600, 200], free, centre)).toEqual({ scale: 0.5, shift: [0, 0] })
  })
})
