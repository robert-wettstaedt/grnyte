import { enrichMarkdownWithReferences, getReferences, remarkReferences } from '#markdown/remark-references'
import type { Root } from 'mdast'
import { unified } from 'unified'
import { describe, expect, it } from 'vitest'

describe('enrichMarkdownWithReferences', () => {
  it('enriches a token whatever its case, like `getReferences` resolves it', () => {
    const out = enrichMarkdownWithReferences('Cap !Routes:4! low !routes:4!', [{ id: 4, name: 'Riss', type: 'routes' }])
    expect(out).not.toContain('!Routes:4!')
    expect(out).not.toContain('!routes:4!')
  })
})

describe('getReferences', () => {
  it('collects ids per type', () => {
    expect(getReferences('see !routes:4! and !users:7!')).toEqual({ areas: [], blocks: [], routes: [4], users: [7] })
  })

  it('reads a token whatever its case, since the match ignores it', () => {
    expect(getReferences('hi !Users:3! on !BLOCKS:9!')).toEqual({ areas: [], blocks: [9], routes: [], users: [3] })
  })
})

describe('remarkReferences', () => {
  const labels = { notFound: (type: string) => `gone ${type}`, unavailable: (type: string) => `away ${type}` }

  const render = (markdown: string) => {
    const tree: Root = {
      children: [{ children: [{ type: 'text', value: markdown }], type: 'paragraph' }],
      type: 'root',
    }
    return JSON.stringify(unified().use(remarkReferences, { labels }).runSync(tree))
  }

  it('renders the label the caller passed for a deleted target', () => {
    const out = render(enrichMarkdownWithReferences('!routes:4!', [{ id: 4, missing: true, name: '', type: 'routes' }]))
    expect(out).toContain('gone routes')
    expect(out).not.toContain('"link"')
  })

  it('renders the other label for a target this device lacks', () => {
    const out = render(
      enrichMarkdownWithReferences('!blocks:9!', [
        { id: 9, missing: true, name: '', type: 'blocks', unavailable: true },
      ]),
    )
    expect(out).toContain('away blocks')
  })

  it('reads the type whatever its case, since the match ignores it', () => {
    const lower = enrichMarkdownWithReferences('!routes:4!', [{ id: 4, missing: true, name: '', type: 'routes' }])
    expect(render(lower.replace('!routes:', '!Routes:'))).toContain('gone routes')

    const found = enrichMarkdownWithReferences('!users:7!', [{ id: 7, name: 'ada', type: 'users' }])
    const out = render(found.replace('!users:', '!USERS:'))
    expect(out).toContain('"url":"/users/7"')
    expect(out).toContain('@ada')
  })

  it('links a found target by id under its name', () => {
    const out = render(enrichMarkdownWithReferences('!areas:2!', [{ id: 2, name: 'Łysa', type: 'areas' }]))
    expect(out).toContain('"url":"/areas/2"')
    expect(out).toContain('Łysa')
  })
})
