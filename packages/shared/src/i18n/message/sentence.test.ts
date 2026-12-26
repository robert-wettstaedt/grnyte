import { splitSentence } from '#i18n/message/sentence'
import { describe, expect, it } from 'vitest'

const PARTS = ['actor', 'name']

describe('splitSentence', () => {
  it('keeps the order of the translation: in German the verb ends the sentence', () => {
    const german = ({ actor, name }: Record<string, string>) => `${actor} hat die Route ${name} hinzugefügt`
    expect(splitSentence(german, PARTS)).toEqual([
      { part: 'actor' },
      { text: ' hat die Route ' },
      { part: 'name' },
      { text: ' hinzugefügt' },
    ])
  })

  it('leaves out a part the sentence does not have, and no empty text stands in for it', () => {
    expect(splitSentence(({ name }) => `You left ${name}`, PARTS)).toEqual([{ text: 'You left ' }, { part: 'name' }])
  })

  it('gives a part each time it is named', () => {
    expect(splitSentence(({ name }) => `${name}, ${name}`, PARTS)).toEqual([
      { part: 'name' },
      { text: ', ' },
      { part: 'name' },
    ])
  })

  it('answers a sentence without parts as one text', () => {
    expect(splitSentence(() => 'You joined', PARTS)).toEqual([{ text: 'You joined' }])
  })
})
