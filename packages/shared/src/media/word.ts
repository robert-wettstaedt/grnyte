/**
 * Which word a sentence about media uses. `none` covers three cases that all have to read
 * the same way: nothing has synced yet, the file is gone, and a submit that mixed the two,
 * where neither "photo" nor "video" is true of the card.
 */
export type MediaWord = 'none' | 'photo' | 'video'

/**
 * Which word a file is: the one test, so the sentence a removal STORES and the sentence a feed
 * card SAYS can never disagree about the same row.
 */
export function mediaWord(file: { bunnyStreamFk: null | string | undefined }): 'photo' | 'video' {
  return file.bunnyStreamFk == null ? 'photo' : 'video'
}

/**
 * The word a removal row stored for the file it removed, or `none` for one written before
 * they did.
 */
export function storedMedia(value: null | string | undefined): MediaWord {
  return value === 'photo' || value === 'video' ? value : 'none'
}
