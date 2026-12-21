import type { LonLat } from '#map/markers/hull'
import { MARKER_ROOM, MAX_ROOM_ZOOM, roomZooms } from '#map/markers/room'
import { describe, expect, it } from 'vitest'

/** Degrees of longitude at the equator that two markers need to stand clear of each other at exactly `zoom`. */
const clearAt = (zoom: number) => (MARKER_ROOM * 360) / (256 * 2 ** zoom)
const block = (lon: number, count: number, id = 1, estimated = false) => ({
  at: [lon, 0] as LonLat,
  count,
  estimated,
  id,
})

describe('roomZooms', () => {
  it('gives blocks that stand apart a full marker from block zoom', () => {
    expect(roomZooms([block(0, 1), block(clearAt(13), 5)])).toEqual([14, 14])
  })

  it('makes the block with fewer routes wait until both fit, whatever their order', () => {
    expect(roomZooms([block(0, 5), block(clearAt(16.3), 1)])).toEqual([14, 16.5])
    expect(roomZooms([block(0, 1), block(clearAt(16.3), 5)])).toEqual([16.5, 14])
  })

  it('never shows a block before it is clear of the closest larger one', () => {
    expect(roomZooms([block(clearAt(15), 5), block(0, 9), block(clearAt(15) + clearAt(17), 1)])).toEqual([15, 14, 17])
  })

  it('lets the older of two equal blocks go first, whatever their order', () => {
    expect(roomZooms([block(0, 3, 7), block(clearAt(18), 3, 8)])).toEqual([14, 18])
    expect(roomZooms([block(0, 3, 8), block(clearAt(18), 3, 7)])).toEqual([18, 14])
  })

  it('counts a block that is not uploaded yet, with a negative id, as the newest', () => {
    expect(roomZooms([block(0, 3, -1), block(clearAt(18), 3, 8)])).toEqual([18, 14])
  })

  it('lets an exact location go before an older estimated one, but not before more routes', () => {
    expect(roomZooms([block(0, 3, 7, true), block(clearAt(18), 3, 8)])).toEqual([18, 14])
    expect(roomZooms([block(0, 4, 7, true), block(clearAt(18), 3, 8)])).toEqual([14, 18])
  })

  it('shows blocks on one spot in full at the last step, so each can be reached', () => {
    expect(roomZooms([block(0, 3), block(0, 2)])).toEqual([14, MAX_ROOM_ZOOM])
  })
})
