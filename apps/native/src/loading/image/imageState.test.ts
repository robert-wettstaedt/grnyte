import { expect, test } from 'vitest'
import { imagePhase, imageRatio, sourceKey } from './imageState'

test('an image is told apart by its address, not by its headers', () => {
  const first = sourceKey({ headers: { Authorization: 'Bearer a' }, uri: 'https://x.test/1' })
  expect(first).toBe(sourceKey({ headers: { Authorization: 'Bearer b' }, uri: 'https://x.test/1' }))
  expect(first).not.toBe(sourceKey({ uri: 'https://x.test/2' }))
})

test('a bundled image is told apart by its asset number, and no source has no key', () => {
  expect(sourceKey(7)).toBe(7)
  expect(sourceKey(undefined)).toBeUndefined()
})

test('a list of sizes is one image', () => {
  expect(sourceKey([{ uri: 'a' }, { uri: 'b' }])).toBe('a b')
})

test('an image keeps its stored ratio', () => {
  expect(imageRatio(1600, 900)).toBe(1600 / 900)
})

test('an image waits until its own file has arrived, then fades, then has landed', () => {
  expect(imagePhase(undefined, undefined, undefined)).toBe('waiting')
  expect(imagePhase('a', undefined, undefined)).toBe('waiting')
  expect(imagePhase('a', 'a', undefined)).toBe('fading')
  expect(imagePhase('a', 'a', 'a')).toBe('landed')
})

test('the next image in a reused box waits again', () => {
  expect(imagePhase('b', 'a', 'a')).toBe('waiting')
  expect(imagePhase('b', 'b', 'a')).toBe('fading')
})
