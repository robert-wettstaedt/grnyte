import type { Nodes, Paragraph, Parent, Root, Text } from 'mdast'
import { type Plugin } from 'unified'

/** Past anything written by hand, and few enough that quotes this deep still fit a phone's width. */
const MAX_DEPTH = 16

/** Quote, list and footnote markers that open a line: parsing thousands of them takes seconds, cut or not. */
const MARKER = String.raw`[ \t]*(?:>|(?:[-*+]|\d{1,9}[.)])[ \t]|\[\^(?:\\[^ \t\r\n]|[^\\[\] \t\r\n])+\]:)`
const TOO_MANY_MARKERS = new RegExp(`^(\\uFEFF?(?:${MARKER}){${MAX_DEPTH}})(?:${MARKER})+`, 'gm')

const CONTAINERS = new Set(['blockquote', 'footnoteDefinition', 'listItem'])
/** Their children are rows or items, not text: the cut falls one level further down. */
const FRAMES = new Set(['list', 'table', 'tableRow'])
const LINES = new Set(['break', 'code', 'heading', 'paragraph', 'tableCell'])

function limitDepth(tree: Root): void {
  const open: { depth: number; node: Parent }[] = [{ depth: 0, node: tree }]
  for (let next = open.pop(); next != null; next = open.pop()) {
    const { depth, node } = next
    if (depth >= MAX_DEPTH && !FRAMES.has(node.type)) {
      const text: Text = { type: 'text', value: wordsOf(node) }
      const paragraph: Paragraph = { children: [text], type: 'paragraph' }
      node.children = [CONTAINERS.has(node.type) ? paragraph : text]
      continue
    }
    for (const child of node.children) if ('children' in child) open.push({ depth: depth + 1, node: child })
  }
}

/** The words under a node, collected without recursion: the depth is the problem. */
function wordsOf(parent: Parent): string {
  let words = ''
  const open: Nodes[] = [...parent.children].reverse()
  for (let node = open.pop(); node != null; node = open.pop()) {
    if (LINES.has(node.type) && words !== '') words += ' '
    if ('children' in node) open.push(...[...node.children].reverse())
    else if ('alt' in node) words += node.alt ?? ''
    else if ('value' in node && node.type !== 'html') words += node.value
  }
  return words
}

/**
 * Text nested deeper than any reader follows becomes its plain words: a few thousand `>` would crash the renderer.
 * Part of the parse and before `remark-gfm`, whose own step there walks the tree by recursion.
 */
export const remarkLimitDepth: Plugin<[], Root> = function () {
  const data = this.data()
  data.fromMarkdownExtensions = [...(data.fromMarkdownExtensions ?? []), { transforms: [limitDepth] }]
  const parse = this.parser
  if (parse != null) this.parser = (source, file) => parse(source.replace(TOO_MANY_MARKERS, '$1'), file)
}
