import { describe, expect, it } from 'vitest'
import type { ReactionChip } from './dto'
import { toComment, withOwnEmoji } from './mapper'

const chip = (emoji: string, names: string[], mine = false): ReactionChip => ({
  count: names.length,
  emoji,
  mine,
  names,
})

describe('withOwnEmoji', () => {
  it("adds the reader to a chip others hold, with their name after the others'", () => {
    expect(withOwnEmoji([chip('🔥', ['mara'])], '🔥', 'ada')).toEqual([chip('🔥', ['mara', 'ada'], true)])
  })

  it('appends a new emoji after the chips already there', () => {
    expect(withOwnEmoji([chip('🔥', ['mara'])], '💪', 'ada')).toEqual([chip('🔥', ['mara']), chip('💪', ['ada'], true)])
  })

  it("moves the reader's mark, count and name from the emoji they held to the new one", () => {
    expect(withOwnEmoji([chip('🔥', ['mara', 'ada'], true), chip('💪', ['tom'])], '💪', 'ada')).toEqual([
      chip('🔥', ['mara']),
      chip('💪', ['tom', 'ada'], true),
    ])
  })

  it("clears the reader's emoji, and drops a chip only they held", () => {
    expect(withOwnEmoji([chip('🔥', ['mara', 'ada'], true)], undefined, 'ada')).toEqual([chip('🔥', ['mara'])])
    expect(withOwnEmoji([chip('🔥', ['mara']), chip('💪', ['ada'], true)], undefined, 'ada')).toEqual([
      chip('🔥', ['mara']),
    ])
  })

  it('leaves chips that already agree as they are', () => {
    const agreed = [chip('🔥', ['mara', 'ada'], true), chip('💪', ['tom'])]
    expect(withOwnEmoji(agreed, '🔥', 'ada')).toEqual(agreed)
    expect(withOwnEmoji([chip('💪', ['tom'])], undefined, 'ada')).toEqual([chip('💪', ['tom'])])
  })

  it("keeps another member's name when the reader shares their display name", () => {
    expect(withOwnEmoji([chip('🔥', ['ada', 'mara', 'ada'], true)], undefined, 'ada')).toEqual([
      chip('🔥', ['ada', 'mara']),
    ])
  })
})

describe('toComment', () => {
  const row = { body: 'hi', id: -3, type: 'comment', userFk: 7, uuid: '0b6c3f0e-4d0a-4c1e-9a43-7d2f5b1e8c90' }

  it('carries the device id, and marks a comment the device has not uploaded yet', () => {
    expect(toComment({ ...row, pending: true }, 7)).toMatchObject({ pending: true, uuid: row.uuid })
    expect(toComment({ ...row, pending: null }, 7).pending).toBe(false)
    expect(toComment(row, 7).pending).toBe(false)
  })
})
