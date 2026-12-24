import { markdownProcessor } from '@grnyte/shared/markdown/processor'
import type { MarkdownGrade } from '@grnyte/shared/markdown/remark-grades'
import type { ReferenceLabels } from '@grnyte/shared/markdown/remark-references'
import type { FootnoteDefinition, Parent, PhrasingContent, Root, RootContent } from 'mdast'
import { visit } from 'unist-util-visit'
import { m } from '../../paraglide/messages'
import { getLocale } from '../../paraglide/runtime'

const labels: ReferenceLabels = {
  notFound: (type) =>
    ({
      areas: m.reference_areaNotFound(),
      blocks: m.reference_blockNotFound(),
      routes: m.reference_routeNotFound(),
      users: m.reference_userNotFound(),
    })[type],
  unavailable: (type) =>
    ({
      areas: m.reference_areaUnavailable(),
      blocks: m.reference_blockUnavailable(),
      routes: m.reference_routeUnavailable(),
      users: m.reference_userUnavailable(),
    })[type],
}

export interface MarkdownTree {
  blocks: RootContent[]
  /** In the order the text first names them; a reference's `label` is its number here. */
  footnotes: FootnoteDefinition[]
}

const KEPT = 200
const caches = new WeakMap<readonly MarkdownGrade[], Map<string, MarkdownTree>>()

/** A paragraph's text and images in turn: text on the two platforms cannot size an image to its width. */
export function imagesApart(nodes: PhrasingContent[]): PhrasingContent[][] {
  const parts: PhrasingContent[][] = [[]]
  for (const node of nodes) {
    const last = parts.at(-1)!
    if (node.type === 'image') {
      if (last.at(-1)?.type === 'break') last.pop()
      parts.push([node], [])
    } else if (last.length > 0) last.push(node)
    // A line starts without the space or the line break that stood beside an image.
    else if (node.type === 'text') {
      const value = node.value.trimStart()
      if (value !== '') last.push({ ...node, value })
    } else if (node.type !== 'break') last.push(node)
  }
  return parts.filter((part) => part.length > 0)
}

/** The tree a renderer draws as it is, once per text and language: a list that scrolls back draws the same text again. */
export function markdownTree(markdown: string, grades: readonly MarkdownGrade[], preview: boolean): MarkdownTree {
  const cache = caches.get(grades) ?? new Map<string, MarkdownTree>()
  caches.set(grades, cache)
  const key = `${getLocale()}:${preview}:${markdown}`
  const kept = cache.get(key)
  if (kept != null) return kept
  if (cache.size >= KEPT) cache.clear()
  const tree = build(markdown, grades, preview)
  cache.set(key, tree)
  return tree
}

/** `preview`: two lines inside a pressable row, so no line breaks, links or images, as the PWA's `short`. */
function build(markdown: string, grades: readonly MarkdownGrade[], preview: boolean): MarkdownTree {
  const processor = markdownProcessor({ disableLinks: preview, grades, labels })
  const root = processor.runSync(processor.parse(preview ? markdown.replace(/[\r\n]+/g, ' ') : markdown)) as Root

  visit(root, (node, index, parent) => {
    // The PWA drops raw HTML too: the tags go, the words between them are text of their own.
    if (node.type === 'html' || node.type === 'definition' || (preview && node.type === 'image')) {
      parent!.children.splice(index!, 1)
      return index!
    }
    // A line break in the source is a space, as HTML draws it.
    if (node.type === 'text') node.value = node.value.replace(/[ \t\r\n]+/g, ' ')
  })
  return numberFootnotes(root)
}

/** Numbers each footnote reference by first use and takes the definitions out of the text, unused ones for good. */
function numberFootnotes(root: Root): MarkdownTree {
  const defined = new Map<string, FootnoteDefinition>()
  visit(root, 'footnoteDefinition', (node, index, parent) => {
    if (!defined.has(node.identifier)) defined.set(node.identifier, node)
    parent!.children.splice(index!, 1)
    // Its own children are visited first: one may be written inside another.
    return index!
  })
  const used: string[] = []
  const number = (parent: Parent) =>
    visit(parent, 'footnoteReference', (node) => {
      if (!used.includes(node.identifier)) used.push(node.identifier)
      node.label = String(used.indexOf(node.identifier) + 1)
    })
  number(root)
  const footnotes: FootnoteDefinition[] = []
  // Grows while it runs: a footnote may name another.
  for (const identifier of used) {
    const definition = defined.get(identifier)
    if (definition == null) continue
    number(definition)
    footnotes.push(definition)
  }
  return { blocks: root.children, footnotes }
}
