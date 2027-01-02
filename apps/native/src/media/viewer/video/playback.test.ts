import { describe, expect, it } from 'vitest'
import { atEnd, beforeSeek, clock, seekTo, SPEEDS, stepTo, triesAgain, waiting } from './playback'

it('offers the six speeds, slowest first', () => {
  expect(SPEEDS).toEqual([0.25, 0.5, 0.75, 1, 1.5, 2])
})

describe('stepTo', () => {
  it('moves a thirtieth of a second', () => {
    expect(stepTo(3, 1, 10)).toBeCloseTo(3.0333, 4)
    expect(stepTo(3, -1, 10)).toBeCloseTo(2.9667, 4)
  })
  it('stays at the start and at the end', () => {
    expect(stepTo(0, -1, 10)).toBe(0)
    expect(stepTo(0.01, -1, 10)).toBe(0)
    expect(stepTo(9.99, 1, 10)).toBe(10)
  })
})

describe('clock', () => {
  it('writes minutes and seconds', () => {
    expect(clock(0)).toBe('0:00')
    expect(clock(7.9)).toBe('0:07')
    expect(clock(75)).toBe('1:15')
    expect(clock(600)).toBe('10:00')
  })
  it('writes 0:00 for a length that is not known yet', () => {
    expect(clock(Number.NaN)).toBe('0:00')
    expect(clock(Number.POSITIVE_INFINITY)).toBe('0:00')
  })
})

describe('seekTo', () => {
  it('stops short of the end, where it still counts as the end', () => {
    expect(seekTo(10, 10)).toBe(9.95)
    expect(atEnd({ duration: 10, playing: false, time: seekTo(10, 10) })).toBe(true)
  })
  it('leaves other moments, and any of a length not known yet', () => {
    expect(seekTo(4, 10)).toBe(4)
    expect(seekTo(4, 0)).toBe(4)
  })
})

describe('beforeSeek', () => {
  const sought = { at: 300, when: 1000 }
  it('is a time far from the target, soon after the seek', () => {
    expect(beforeSeek(20, sought, 1500)).toBe(true)
  })
  it('is not the target, a late answer, or any time without a seek', () => {
    expect(beforeSeek(300.4, sought, 1500)).toBe(false)
    expect(beforeSeek(20, sought, 3000)).toBe(false)
    expect(beforeSeek(20, undefined, 1500)).toBe(false)
  })
})

describe('atEnd', () => {
  const paused = { duration: 10, playing: false, time: 4 }
  it('is the end for a video that stopped or was dragged there', () => {
    expect(atEnd({ ...paused, time: 10 })).toBe(true)
    expect(atEnd({ ...paused, time: 9.95 })).toBe(true)
    expect(atEnd({ ...paused, time: 9.8 })).toBe(false)
  })
  it('is not the end while the last moment still plays', () => {
    expect(atEnd({ ...paused, playing: true, time: 9.95 })).toBe(false)
  })
  it('is not the end before the length is known', () => {
    expect(atEnd({ ...paused, duration: 0, time: 0 })).toBe(false)
  })
})

describe('waiting', () => {
  it('waits while the player loads', () => {
    expect(waiting('loading', false)).toBe(true)
    expect(waiting('idle', false)).toBe(true)
    expect(waiting('error', false)).toBe(false)
    expect(waiting('readyToPlay', false)).toBe(false)
  })
  it('never waits at the end, where nothing is left to load', () => {
    expect(waiting('loading', true)).toBe(false)
  })
})

describe('triesAgain', () => {
  it('leaves a failure alone while session and connection are the ones it failed with', () => {
    expect(triesAgain('error', 'true a', 'true a')).toBe(false)
  })
  it('tries again once they are new, also when the failure arrives after the change', () => {
    expect(triesAgain('error', 'false a', 'true a')).toBe(true)
  })
  it('leaves a video that loads or plays alone when they change', () => {
    expect(triesAgain('readyToPlay', 'true a', 'true b')).toBe(false)
    expect(triesAgain('loading', 'true a', 'true b')).toBe(false)
  })
})
