import { describe, expect, it } from 'vitest'
import { parseCredit } from './attribution'

describe('parseCredit', () => {
  it("reads the browser's parse of a credit: a safe link stays, a javascript: one is only its text", () => {
    expect(parseCredit('© <a href="https://a.test/">Survey</a> <a href="javascript:alert(1)">Click</a>')).toEqual([
      { text: '© ' },
      { href: 'https://a.test/', text: 'Survey' },
      { text: ' ' },
      { text: 'Click' },
    ])
  })
})
