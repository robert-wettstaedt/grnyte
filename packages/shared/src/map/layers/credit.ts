export interface CreditElement extends CreditNode {
  getAttribute(name: string): null | string
  /** Answers SVG's `xlink:href` as `href` in the XLink namespace. */
  getAttributeNS(namespace: string, name: string): null | string
  tagName: string
}

/** A parsed HTML node; a browser `Node` fits. A parser must read as a browser does: entities decoded, attribute
 *  names lowercased, a link inside a link split into two, the DOM's `nodeType` numbers. */
export interface CreditNode {
  childNodes: Iterable<CreditNode>
  nodeType: number
  textContent: null | string
}

/** One piece of a rendered credit: plain text, or a link when `href` is set. */
export interface CreditPart {
  href?: string
  text: string
}

const ELEMENT_NODE = 1
const TEXT_NODE = 3
/** Browsers stop nesting here too. Without a limit one deep credit overflows the stack for its whole region. */
const MAX_DEPTH = 512

// `DESC` and `TITLE` are SVG's tooltip and a11y text, which is not a credit either.
const NON_PROSE = new Set(['DESC', 'METADATA', 'NOSCRIPT', 'SCRIPT', 'STYLE', 'TEMPLATE', 'TITLE'])

/**
 * Region credits are stored as HTML and the links in them are required by the licence, but the
 * string is region-admin input: reduced here to text and http(s) links, never rendered as HTML.
 */
export function creditParts(root: CreditNode): CreditPart[] {
  const parts: CreditPart[] = []
  collect(root, parts, 0)
  return parts.filter((part) => part.text !== '')
}

/** Depth-first: a pasted credit routinely wraps its link in a `<span>`, and a link one level
 *  down is still the link the licence wants. */
function collect(parent: CreditNode, parts: CreditPart[], depth: number): void {
  for (const node of proseNodes(parent, depth)) {
    if (!isElement(node)) {
      parts.push({ text: node.textContent ?? '' })
    } else if (node.tagName.toUpperCase() === 'A') {
      parts.push(linkPart(node, depth))
    } else {
      collect(node, parts, depth + 1)
    }
  }
}

function linkPart(anchor: CreditElement, depth: number): CreditPart {
  const href = safeHref(anchor)
  const text = proseText(anchor, depth + 1).trim()
  if (href == null) return { text }
  // A logo-only credit has no text of its own, and the host beats dropping the link.
  return { href, text: text === '' ? new URL(href).host : text }
}

/** An anchor's label, minus the parts `textContent` would sweep in with it. */
const proseText = (element: CreditElement, depth: number): string =>
  proseNodes(element, depth)
    .map((node) => (isElement(node) ? proseText(node, depth + 1) : (node.textContent ?? '')))
    .join('')

const isElement = (node: CreditNode): node is CreditElement => node.nodeType === ELEMENT_NODE

/** The children that carry something to read: text, and elements that are not code. By tag name, since SVG
 *  and MathML keep their case. Comments are neither. */
const proseNodes = (parent: CreditNode, depth: number): CreditNode[] =>
  (depth > MAX_DEPTH ? [] : [...parent.childNodes]).filter((node) =>
    isElement(node) ? !NON_PROSE.has(node.tagName.toUpperCase()) : node.nodeType === TEXT_NODE,
  )

/** Absolute http(s) only. The resolved `href` property would turn a bare `<a>` into a link back
 *  into grnyte, presented as somebody's attribution. `xlink:href` is SVG's legacy spelling. */
function safeHref(anchor: CreditElement): string | undefined {
  // `getAttribute` gives '' rather than null for `href=""`, so `??` would never reach the xlink
  // spelling. That prefix only binds inside `<svg>`, where the parser adjusts foreign attributes.
  const direct = anchor.getAttribute('href')
  const raw =
    direct == null || direct.trim() === '' ? anchor.getAttributeNS('http://www.w3.org/1999/xlink', 'href') : direct
  if (raw == null || raw.trim() === '') {
    return undefined
  }

  try {
    // A fixed https base, so a protocol-relative `//host/path` resolves while a genuinely
    // relative href still fails: it would resolve against this base, not the credit's own host.
    const url = new URL(raw, 'https://invalid.localhost/')
    if (url.hostname === 'invalid.localhost') {
      return undefined
    }
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined
  } catch {
    return undefined
  }
}
