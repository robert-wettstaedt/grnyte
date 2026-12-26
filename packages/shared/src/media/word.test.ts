import { mediaWord, storedMedia } from '#media/word'
import { expect, it } from 'vitest'

it('calls a file with a stream a video and any other a photo', () => {
  expect(mediaWord({ bunnyStreamFk: 'a-stream' })).toBe('video')
  expect(mediaWord({ bunnyStreamFk: null })).toBe('photo')
  expect(mediaWord({ bunnyStreamFk: undefined })).toBe('photo')
})

it('reads the word a removal stored, and none for anything else', () => {
  expect(storedMedia('photo')).toBe('photo')
  expect(storedMedia('video')).toBe('video')
  expect(storedMedia('/topos/12.jpg')).toBe('none')
  expect(storedMedia(null)).toBe('none')
})
