import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createControls, type Controls } from './controls'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const playingVideo = () => {
  const controls = createControls(() => {})
  controls.reset('timed')
  controls.setPlaying(true)
  return controls
}

const expectHiddenAfterTheWait = (controls: Controls) => {
  vi.advanceTimersByTime(2999)
  expect(controls.shown).toBe(true)
  vi.advanceTimersByTime(1)
  expect(controls.shown).toBe(false)
}

describe('a tap', () => {
  it('hides and shows a photo’s controls, which never hide by themselves', () => {
    const controls = createControls(() => {})
    vi.advanceTimersByTime(60_000)
    expect(controls.shown).toBe(true)
    controls.tap()
    expect(controls.shown).toBe(false)
    controls.tap()
    expect(controls.shown).toBe(true)
  })

  it('does nothing while there is nothing to hide them for', () => {
    const controls = createControls(() => {})
    controls.reset('pinned')
    controls.tap()
    expect(controls.shown).toBe(true)
  })

  it('does nothing while a control is in use', () => {
    const controls = playingVideo()
    controls.hold('scrub', true)
    controls.tap()
    expect(controls.shown).toBe(true)
  })

  it('hides a paused video’s controls for good', () => {
    const controls = createControls(() => {})
    controls.reset('timed')
    controls.tap()
    vi.advanceTimersByTime(60_000)
    expect(controls.shown).toBe(false)
  })
})

describe('the wait', () => {
  it('hides a playing video’s controls after 3 seconds', () => {
    const controls = playingVideo()
    expectHiddenAfterTheWait(controls)
  })

  it('does not run while the video is paused or waiting', () => {
    const controls = createControls(() => {})
    controls.reset('timed')
    vi.advanceTimersByTime(60_000)
    expect(controls.shown).toBe(true)
    controls.setPlaying(true)
    controls.setPlaying(false)
    vi.advanceTimersByTime(60_000)
    expect(controls.shown).toBe(true)
  })

  it('starts again with every reveal', () => {
    const controls = playingVideo()
    vi.advanceTimersByTime(2000)
    controls.reveal()
    vi.advanceTimersByTime(2000)
    expect(controls.shown).toBe(true)
    vi.advanceTimersByTime(1000)
    expect(controls.shown).toBe(false)
  })

  it('waits for a held control, then runs in full', () => {
    const controls = playingVideo()
    controls.hold('scrub', true)
    vi.advanceTimersByTime(60_000)
    expect(controls.shown).toBe(true)
    controls.hold('scrub', false)
    expectHiddenAfterTheWait(controls)
  })

  it('shows them again on the next page, which is not playing yet', () => {
    const controls = playingVideo()
    controls.hold('menu', true)
    vi.advanceTimersByTime(3000)
    controls.tap()
    // The video that leaves says so itself.
    controls.setPlaying(false)
    controls.reset('timed')
    expect(controls.shown).toBe(true)
    vi.advanceTimersByTime(60_000)
    expect(controls.shown).toBe(true)
    // The hold of the page before is gone with it.
    controls.tap()
    expect(controls.shown).toBe(false)
  })
})

describe('a screen reader', () => {
  it('keeps the controls, whatever plays or taps', () => {
    const controls = playingVideo()
    controls.setKeep(true)
    vi.advanceTimersByTime(60_000)
    controls.tap()
    expect(controls.shown).toBe(true)
  })

  it('brings hidden controls back when it is switched on', () => {
    const controls = playingVideo()
    vi.advanceTimersByTime(3000)
    controls.setKeep(true)
    expect(controls.shown).toBe(true)
    controls.setKeep(false)
    vi.advanceTimersByTime(3000)
    expect(controls.shown).toBe(false)
  })
})

it('tells a change once', () => {
  const told = vi.fn()
  const controls = createControls(told)
  controls.reveal()
  controls.tap()
  controls.tap()
  expect(told.mock.calls).toEqual([[false], [true]])
})

it('still hides for a video that played before its page was told', () => {
  const controls = createControls(() => {})
  controls.setPlaying(true)
  controls.reset('timed')
  vi.advanceTimersByTime(3000)
  expect(controls.shown).toBe(false)
})
