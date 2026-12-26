import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const native = vi.hoisted(() => ({ hide: vi.fn(), preventAutoHideAsync: vi.fn(async () => true), setOptions: vi.fn() }))
const platform = vi.hoisted(() => ({ OS: 'ios' }))
vi.mock('expo-splash-screen', () => native)
vi.mock('react-native', () => ({ Platform: platform }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.resetModules()
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

/** The splash of a fresh start, and whether its end has been answered. */
async function onA(os: 'android' | 'ios') {
  platform.OS = os
  const splash = await import('./splash')
  const gone = vi.fn()
  return { ...splash, end: () => void splash.endSplash().then(gone), gone }
}

test('iOS keeps the splash until the page has drawn, and takes it away in one frame', async () => {
  const { end, gone, holdSplash, splashIsUp } = await onA('ios')
  holdSplash()
  expect(native.preventAutoHideAsync).toHaveBeenCalledOnce()
  expect(native.setOptions).toHaveBeenCalledWith({ duration: 100, fade: false })
  expect(splashIsUp()).toBe(true)

  end()
  await vi.advanceTimersByTimeAsync(99)
  expect(native.hide).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(native.hide).toHaveBeenCalledOnce()
  expect(gone).toHaveBeenCalledOnce()
  expect(splashIsUp()).toBe(false)
})

test('Android draws only once the splash goes, so the page waits until it has faded', async () => {
  const { end, gone, holdSplash } = await onA('android')
  holdSplash()
  end()
  expect(native.hide).toHaveBeenCalledOnce()
  await vi.advanceTimersByTimeAsync(149)
  expect(gone).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(gone).toHaveBeenCalledOnce()
})

test('a second end hides nothing and waits with the first', async () => {
  const { end, gone, holdSplash, splashIsUp } = await onA('android')
  holdSplash()
  end()
  await vi.advanceTimersByTimeAsync(100)
  end()
  expect(gone).not.toHaveBeenCalled()
  expect(splashIsUp()).toBe(true)
  await vi.advanceTimersByTimeAsync(50)
  expect(gone).toHaveBeenCalledTimes(2)
  expect(native.hide).toHaveBeenCalledOnce()
  expect(splashIsUp()).toBe(false)
})

test('a splash that nobody holds is not up, and its end is answered at once', async () => {
  const { end, gone, splashIsUp } = await onA('ios')
  expect(splashIsUp()).toBe(false)
  end()
  await vi.advanceTimersByTimeAsync(0)
  expect(gone).toHaveBeenCalledOnce()
  expect(native.hide).not.toHaveBeenCalled()
})

test('a takeover waits for our own end on iOS, and on Android from the moment the splash is let go', async () => {
  const ios = await onA('ios')
  expect(ios.untilGone(true, false)).toBeUndefined()
  expect(ios.untilGone(true, true)).toBe(0)

  const android = await onA('android')
  expect(android.untilGone(false, false)).toBeUndefined()
  expect(android.untilGone(true, false)).toBe(150)
  expect(android.untilGone(true, true)).toBe(150)
})
