import type { Nodes, Paragraph, Strong } from 'mdast'
import { describe, expect, it } from 'vitest'
import { setLocale } from '../../paraglide/runtime'
import { GRADES, SAMPLES } from './samples'
import { imagesApart, markdownTree } from './tree'

const strong = ({ data }: Strong, inner: string) => {
  if (data?.missing) return `<gone>${inner}</gone>`
  return data?.gradeId == null ? inner : `<badge ${data.gradeId}>${inner}</badge>`
}

/** The tree as short markup, so each expectation reads like the PWA's HTML for the same sample. */
function markup(node: Nodes): string {
  const inner = 'children' in node ? node.children.map(markup).join('') : ''
  switch (node.type) {
    case 'footnoteReference':
      return `[${node.label}]`
    case 'image':
      return `<img ${node.url}>`
    case 'link':
      return `<a ${node.url}>${inner}</a>`
    case 'strong':
      return strong(node, inner)
    default:
      return 'value' in node ? node.value : inner
  }
}

const read = (markdown: string, preview = false) => {
  const { blocks, footnotes } = markdownTree(markdown, GRADES, preview)
  return { blocks: blocks.map(markup), footnotes: footnotes.map(markup) }
}

describe('markdownTree', () => {
  it('draws a line that goes on in the source as one line, and keeps the lines of code', () => {
    const { blocks } = read(SAMPLES.basic)
    expect(blocks).toContain('Linebreak, and a line that goes on.')
    expect(blocks).toContain('let a = 1\n  let b')
  })

  it('numbers footnotes by first use and lists them in that order', () => {
    const { blocks, footnotes } = read(SAMPLES.gfm)
    expect(blocks).toContain('Note[1], more[2], again[1].')
    expect(footnotes).toEqual(['The first note.', 'The second note.'])
  })

  it('lists a footnote that only another footnote names', () => {
    const { blocks, footnotes } = read('Text[^a].\n\n[^b]: Deep.\n[^a]: See[^b].')
    expect(blocks).toEqual(['Text[1].'])
    expect(footnotes).toEqual(['See[2].', 'Deep.'])
  })

  it('lists a footnote that is written inside another one', () => {
    const { blocks, footnotes } = read('A[^a] B[^b] C[^c].\n\n[^a]: One.\n\n    [^b]: Two.\n\n[^c]: Three.')
    expect(blocks).toEqual(['A[1] B[2] C[3].'])
    expect(footnotes).toEqual(['One.', 'Two.', 'Three.'])
  })

  it('links a reference by id, and leaves a deleted or unavailable one as its label', () => {
    expect(read(SAMPLES.refs).blocks).toEqual([
      'See <a /routes/12>Łysa Góra 🧗</a> on <a /blocks/3>Big Boulder</a> by <a /users/7>@anna</a>. Gone: <gone>Area not found</gone>. Offline: <gone>Route unavailable offline</gone>.',
    ])
  })

  it('reads a kept text again when the language changes', () => {
    read(SAMPLES.refs)
    setLocale('de', { reload: false })
    const { blocks } = read(SAMPLES.refs)
    setLocale('en', { reload: false })
    expect(blocks[0]).toContain('<gone>Gebiet nicht gefunden</gone>')
  })

  it('badges the grades the PWA badges', () => {
    expect(read(SAMPLES.grades).blocks).toEqual([
      'Start is <badge 10>FB 6A</badge>, the top is <badge 14>FB 7A</badge>. Also <badge 24>V17</badge> and <badge 3>FB 4+</badge>. Not in 4+ Stunden. Edge: (<badge 10>V3</badge>).',
    ])
  })

  it('reads a text again once the grades have loaded', () => {
    expect(markdownTree('Top: 6A', [], false).blocks.map(markup)).toEqual(['Top: 6A'])
    expect(markdownTree('Top: 6A', GRADES, false).blocks.map(markup)).toEqual(['Top: <badge 10>FB 6A</badge>'])
  })

  it('drops raw HTML and every unsafe target, and resolves a link written by reference', () => {
    expect(read(SAMPLES.unsafe).blocks).toEqual([
      'click <a https://a.example>ok</a> pic x <a https://b.example>y</a>',
      'some raw text',
    ])
  })

  it('takes the first of two definitions, the one whose target was checked', () => {
    expect(read('[a][x] ![b][X]\n\n[x]: https://one.example\n[x]: https://two.example').blocks).toEqual([
      '<a https://one.example>a</a> <img https://one.example>',
    ])
  })

  it('reads a preview as one block without links or images', () => {
    expect(read('First [link](https://a.example)\n\n![pic](https://a.example/p.jpg) last', true).blocks).toEqual([
      'First link  last',
    ])
  })
})

describe('imagesApart', () => {
  const parts = (markdown: string) => {
    const [paragraph] = markdownTree(markdown, GRADES, false).blocks
    return imagesApart((paragraph as Paragraph).children).map((part) => part.map(markup).join(''))
  }

  it('puts each image between the lines, without the space that stood beside it', () => {
    expect(parts('Before ![a](https://a.example/1.jpg) *after* it.')).toEqual([
      'Before ',
      '<img https://a.example/1.jpg>',
      'after it.',
    ])
  })

  it('leaves no empty line between two images', () => {
    expect(parts('![a](https://a.example/1.jpg) ![b](https://a.example/2.jpg)')).toEqual([
      '<img https://a.example/1.jpg>',
      '<img https://a.example/2.jpg>',
    ])
  })

  it('leaves no line break at the edge of an image', () => {
    expect(parts('![a](https://a.example/1.jpg)  \n![b](https://a.example/2.jpg)  \ncaption')).toEqual([
      '<img https://a.example/1.jpg>',
      '<img https://a.example/2.jpg>',
      'caption',
    ])
  })

  it('keeps a paragraph without images whole', () => {
    expect(parts(' Some *words* here')).toEqual(['Some words here'])
  })
})
