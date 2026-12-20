import { describe, expect, it } from 'vitest'
import { commentIdSchema, postCommentSchema } from './dto'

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
