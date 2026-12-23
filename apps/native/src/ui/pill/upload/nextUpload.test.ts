import { expect, it } from 'vitest'
import { nextUpload } from './nextUpload'

it('counts against the most changes it held, and starts over once it is empty', () => {
  const steps = [3, 5, 4, 1, 0, 3]
  let total = 0
  const seen = steps.map((left) => {
    const upload = nextUpload(total, left)
    total = upload.total
    return upload
  })
  expect(seen).toEqual([
    { done: 1, total: 3 },
    { done: 1, total: 5 },
    { done: 2, total: 5 },
    { done: 5, total: 5 },
    { done: 0, total: 0 },
    { done: 1, total: 3 },
  ])
})
