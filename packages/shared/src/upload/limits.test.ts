import {
  extensionOf,
  imageMimeOf,
  imageRejection,
  isHeic,
  isImageFileName,
  isVideoFile,
  MAX_IMAGE_SIZE,
} from '#upload/limits'
import { describe, expect, it } from 'vitest'

describe('extensionOf', () => {
  it('lowercases and strips the dot', () => {
    expect(extensionOf('IMG_2041.JPG')).toBe('jpg')
    expect(extensionOf('photo.heic')).toBe('heic')
    expect(extensionOf('archive.tar.gz')).toBe('gz')
  })

  it('returns null without an extension', () => {
    expect(extensionOf('README')).toBeNull()
    expect(extensionOf('trailing.')).toBeNull()
  })
})

describe('isImageFileName / isHeic', () => {
  it('accepts the supported raster formats only', () => {
    expect(isImageFileName('a.jpeg')).toBe(true)
    expect(isImageFileName('a.HEIC')).toBe(true)
    expect(isImageFileName('a.svg')).toBe(false)
    expect(isImageFileName('a.mp4')).toBe(false)
  })

  it('flags heic/heif for conversion', () => {
    expect(isHeic('a.heif')).toBe(true)
    expect(isHeic('a.jpg')).toBe(false)
  })
})

describe('isVideoFile', () => {
  it('routes by MIME type, rescuing empty-MIME files by extension', () => {
    expect(isVideoFile({ name: 'clip.weird', type: 'video/quicktime' })).toBe(true)
    expect(isVideoFile({ name: 'clip.MOV', type: '' })).toBe(true)
    expect(isVideoFile({ name: 'photo.jpg', type: 'image/jpeg' })).toBe(false)
  })
})

describe('imageMimeOf', () => {
  it('falls back by extension when the browser reports an empty MIME type', () => {
    expect(imageMimeOf('IMG_2041.HEIC')).toBe('image/heic')
    expect(imageMimeOf('a.jpg')).toBe('image/jpeg')
    expect(imageMimeOf('a.txt')).toBeUndefined()
  })
})

describe('imageRejection', () => {
  const file = (name: string, size: number) => ({ name, size })

  it('accepts a supported image within the size cap', () => {
    expect(imageRejection(file('IMG_2041.HEIC', 1024))).toBeNull()
    expect(imageRejection(file('a.jpg', MAX_IMAGE_SIZE))).toBeNull()
  })

  it('rejects an unsupported type before complaining about size', () => {
    // Type wins: a 90MB PDF is refused for being a PDF, which is the actionable reason.
    expect(imageRejection(file('notes.pdf', MAX_IMAGE_SIZE * 2))).toBe('invalidType')
  })

  it('rejects an oversized image', () => {
    expect(imageRejection(file('huge.jpg', MAX_IMAGE_SIZE + 1))).toBe('tooLarge')
  })
})
