import { commentIdSchema, postCommentSchema, toggleReactionSchema } from '#entities/feed/reaction/schema'
import { afterEach, describe, expect, it, vi } from 'vitest'

const uuid = '0b6c3f0e-4d0a-4c1e-9a43-7d2f5b1e8c90'

describe('comment ids', () => {
  it('names a comment by its serial or by its device id', () => {
    expect(commentIdSchema.parse({ commentId: 7 })).toEqual({ commentId: 7 })
    expect(commentIdSchema.parse({ commentId: uuid })).toEqual({ commentId: uuid })
    expect(postCommentSchema.parse({ body: 'hi', eventId: 1, parentId: uuid, uuid })).toMatchObject({
      parentId: uuid,
      uuid,
    })
  })

  it('refuses a string that is not a uuid', () => {
    expect(commentIdSchema.safeParse({ commentId: '7' }).success).toBe(false)
    expect(postCommentSchema.safeParse({ body: 'hi', eventId: 1, uuid: 'abc' }).success).toBe(false)
  })
})

describe('the emoji of a reaction', () => {
  const sent = (emoji: string) => toggleReactionSchema.safeParse({ emoji, eventId: 1 }).data?.emoji

  it.each([
    ['a plain one', '🔥'],
    ['a skin tone', '👍🏽'],
    ['a joined one', '🧗‍♀️'],
    ['a flag', '🇩🇪'],
    ['a keycap', '1️⃣'],
    ['the flag of England', '🏴󠁧󠁢󠁥󠁮󠁧󠁿'],
    ['a recent one', '🫠'],
  ])('takes %s', (_kind, emoji) => {
    expect(sent(emoji)).toBe(emoji)
  })

  it('drops the selector the picker adds to an emoji that needs none, and keeps the one a heart needs', () => {
    expect(sent('👍\uFE0F')).toBe('👍')
    expect(sent('⌚\uFE0F\uFE0F')).toBe('⌚')
    expect(sent('❤\uFE0F')).toBe('❤\uFE0F')
  })

  it.each(['👍👍', 'a', '', '❤', '©', '🇽🇽', '👩‍👍'])('refuses %j', (emoji) => {
    expect(sent(emoji)).toBeUndefined()
  })

  it('agrees with the RGI set of this engine on every character', { timeout: 30_000 }, () => {
    const rgi = new RegExp('^\\p{RGI_Emoji}$', 'v')
    const differ: string[] = []
    for (let code = 0; code <= 0x10ffff; code++) {
      const char = String.fromCodePoint(code)
      // The engine may not know an emoji newer than itself.
      if (/\p{Cn}/u.test(char)) continue
      const kept = /\p{Emoji_Presentation}/u.test(char) ? char : `${char}\uFE0F`
      if ((sent(char) === char) !== rgi.test(char)) differ.push(char)
      if ((sent(`${char}\uFE0F`) === kept) !== rgi.test(kept)) differ.push(`${char}\uFE0F`)
    }
    expect(differ).toEqual([])
  })
})

describe('on an engine without the `v` flag', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('takes an emoji', async () => {
    // The error Hermes throws, the engine of the native app.
    vi.stubGlobal(
      'RegExp',
      class extends RegExp {
        constructor(pattern: RegExp | string, flags?: string) {
          if (flags?.includes('v')) throw new SyntaxError('Invalid RegExp: Invalid flags')
          super(pattern, flags)
        }
      },
    )
    vi.resetModules()
    const schema = await import('#entities/feed/reaction/schema')

    expect(schema.toggleReactionSchema.parse({ emoji: '🔥', eventId: 1 }).emoji).toBe('🔥')
  })
})

it('accepts a tap that still names its reactor, as older tabs and queued taps do, and drops the field', () => {
  const tap = { emoji: '🔥', eventId: 1, on: true }

  expect(toggleReactionSchema.parse({ ...tap, userId: 7 })).toEqual(tap)
})
