import { CREDIT_CASES } from '@grnyte/shared/map/layers/credit.cases'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
// The class Expo installs as the app's global `URL`.
import { URL as ExpoUrl } from 'whatwg-url-minimum'
import { parseCredit } from './credit'

beforeAll(() => void vi.stubGlobal('URL', ExpoUrl))
afterAll(() => void vi.unstubAllGlobals())

describe('parseCredit', () => {
  it.each(CREDIT_CASES)('$name', ({ html, parts }) => {
    expect(parseCredit(html)).toEqual(parts)
  })

  it('cuts off a credit nested deeper than a browser would, instead of overflowing the stack', () => {
    expect(parseCredit('<b>'.repeat(600) + 'Survey')).toEqual([])
    expect(parseCredit('<b>'.repeat(400) + 'Survey')).toEqual([{ text: 'Survey' }])
  })

  it('shows a very long credit without its links, since a few thousand characters can parse to millions of nodes', () => {
    const reopened = Array.from({ length: 200 }, (_, i) => `<b a=${i}>`).join('')
    expect(parseCredit(`<p>${reopened}${'<p>x'.repeat(200)}`)).toEqual([{ text: 'x'.repeat(200) }])
    expect(parseCredit('<'.repeat(100_000))).toEqual([{ text: '<'.repeat(2000) }])
  })
})
