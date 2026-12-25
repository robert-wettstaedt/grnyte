import { describe, expect, it } from 'vitest'
import { toComment } from './mapper'

describe('toComment', () => {
  const row = { body: 'hi', id: -3, type: 'comment', userFk: 7, uuid: '0b6c3f0e-4d0a-4c1e-9a43-7d2f5b1e8c90' }

  it('carries the device id, and marks a comment the device has not uploaded yet', () => {
    expect(toComment({ ...row, pending: true }, 7)).toMatchObject({ pending: true, uuid: row.uuid })
    expect(toComment({ ...row, pending: null }, 7).pending).toBe(false)
    expect(toComment(row, 7).pending).toBe(false)
  })
})
