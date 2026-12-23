// @vitest-environment jsdom
import { creditParts, type CreditElement, type CreditNode } from '#map/layers/credit'
import { CREDIT_CASES } from '#map/layers/credit.cases'
import { describe, expect, it } from 'vitest'

const parseCredit = (html: string) => creditParts(new DOMParser().parseFromString(html, 'text/html').body)

describe('creditParts', () => {
  it.each(CREDIT_CASES)('$name', ({ html, parts }) => {
    expect(parseCredit(html)).toEqual(parts)
  })
})

// By hand, because a browser's parser stops nesting at 512 levels and a native one may not.
describe('a credit nested deeper than any browser would parse', () => {
  const text = (textContent: string): CreditNode => ({ childNodes: [], nodeType: 3, textContent })
  const element = (tagName: string, child: CreditNode, href: null | string = null): CreditElement => ({
    childNodes: [child],
    getAttribute: () => href,
    getAttributeNS: () => null,
    nodeType: 1,
    tagName,
    textContent: null,
  })
  const nested = (levels: number) => {
    let node = text('Survey')
    for (let i = 0; i < levels; i++) node = element('SPAN', node)
    return node
  }

  it('is read down to 500 levels', () => {
    expect(creditParts(element('BODY', nested(500)))).toEqual([{ text: 'Survey' }])
  })

  it('is cut off instead of overflowing the stack', () => {
    expect(creditParts(element('BODY', nested(10_000)))).toEqual([])
  })

  it('is cut off inside a link too, which keeps its address', () => {
    expect(creditParts(element('BODY', element('A', nested(10_000), 'https://a.test/')))).toEqual([
      { href: 'https://a.test/', text: 'a.test' },
    ])
  })
})
