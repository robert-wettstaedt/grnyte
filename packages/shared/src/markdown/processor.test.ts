import { markdownProcessor } from '#markdown/processor'
import type { Root } from 'mdast'
import { describe, expect, it } from 'vitest'

const labels = { notFound: (type: string) => `gone ${type}`, unavailable: (type: string) => `away ${type}` }

const tree = (markdown: string, disableLinks = false): string => {
  const processor = markdownProcessor({ disableLinks, grades: [{ FB: '6A', id: 10, V: 'V3' }], labels })
  return JSON.stringify(processor.runSync(processor.parse(markdown)) as Root)
}

describe('markdownProcessor', () => {
  it('leaves the words of an unsafe link and none of its target', () => {
    const out = tree('[tap](javascript:alert(1)) and [x][i]\n\n[i]: DATA:text/html,1')
    expect(out).toContain('tap')
    expect(out).not.toContain('javascript')
    expect(out).not.toContain('"link')
  })

  it('reads GitHub-flavoured Markdown', () => {
    expect(tree('| a |\n|---|\n| b |')).toContain('"table"')
  })

  it("marks a grade with its id, for a renderer that draws the band's colour itself", () => {
    expect(tree('about 6a')).toContain('"gradeId":10')
  })

  it('turns every link into plain strong text where links are off', () => {
    expect(tree('[ok](https://a.example)')).toContain('"link"')
    expect(tree('[ok](https://a.example)', true)).not.toContain('"link"')
  })

  it('keeps the words of nesting too deep to draw, in blocks and in text', () => {
    const quotes = tree(`${'>'.repeat(4990)}deep`)
    expect(quotes).toContain('deep')
    expect(quotes.split('"blockquote"').length).toBeLessThan(50)
    const emphasis = tree(`${'*a '.repeat(900)}deep${' b*'.repeat(900)}`)
    expect(emphasis).toContain('deep')
    expect(emphasis.split('"emphasis"').length).toBeLessThan(50)
    const list = tree(Array.from({ length: 60 }, (_, level) => `${'  '.repeat(level)}- level${level}`).join('\n'))
    expect(list).toContain('level59')
    expect(list.split('"listItem"').length).toBeLessThan(50)
  })

  it('reads text that would nest tens of thousands deep, without the time or the stack for it', () => {
    const footnotes = '[^a]: '
    for (const hostile of ['>', '- ', '1. ', ' > * ', footnotes, '>[^a]:', '- '.repeat(9) + footnotes]) {
      const out = tree(`${hostile.repeat(20_000)}deep`)
      expect(out).toContain('deep')
      expect(out.length).toBeLessThan(10_000)
    }
    for (const prefix of [footnotes, '[^a\u00A0b]: ', '\uFEFF'])
      expect(tree(`${prefix}${'- '.repeat(20_000)}deep`)).toContain('deep')
  })

  it('keeps a word whole and an image as its words where it cuts', () => {
    const quotes = '>'.repeat(16)
    const out = tree(`${quotes}w**or**d ![pic](https://a.example/p.jpg) <b>end</b>  \n${quotes}next`)
    expect(out).toContain('"value":"word pic end next"')
  })

  it('leaves a long line of dashes in code as it is', () => {
    const line = '-'.repeat(80)
    expect(tree(`\`\`\`\n${line}\n\`\`\``)).toContain(line)
  })

  it('makes a link written by reference a plain one, title included', () => {
    const out = tree('[a][x] ![b][x]\n\n[x]: https://one.example "words"')
    expect(out).not.toContain('Reference"')
    // Once each on the link, the image and the definition.
    expect(out.split('"title":"words"')).toHaveLength(4)
  })
})
