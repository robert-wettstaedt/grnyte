import { describe, expect, it } from 'vitest'
import { parseRowParam, swapSegment, uploaded } from './deviceId.svelte'

const UUID = '3e9c5f6a-0b1d-4e2f-9a4b-5c6d7e8f9a01'

describe('parseRowParam', () => {
  it('reads a serial, a negative device nid and a device uuid', () => {
    expect(parseRowParam('42')).toEqual({ nid: 42 })
    expect(parseRowParam('-7')).toEqual({ nid: -7 })
    expect(parseRowParam(UUID.toUpperCase())).toEqual({ uuid: UUID })
  })

  it('names no row for anything else', () => {
    expect(parseRowParam('abc')).toEqual({ nid: 0 })
    expect(parseRowParam(undefined)).toEqual({ nid: 0 })
  })
})

describe('swapSegment', () => {
  it('forwards the page, a sub-page and its query alike', () => {
    expect(swapSegment(new URL(`https://x.test/blocks/${UUID}`), UUID, 42)).toBe('/blocks/42')
    expect(swapSegment(new URL('https://x.test/blocks/-7/routes/add?from=map'), '-7', UUID)).toBe(
      `/blocks/${UUID}/routes/add?from=map`,
    )
  })
})

it('calls a row uploaded once it has a serial from the server', () => {
  expect(uploaded({ id: 7 })).toBe(true)
  expect(uploaded({ id: -3 })).toBe(false)
})
