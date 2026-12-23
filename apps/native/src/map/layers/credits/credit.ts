import { creditParts, type CreditElement, type CreditNode, type CreditPart } from '@grnyte/shared/map/layers/credit'
import { parse, type DefaultTreeAdapterTypes } from 'parse5'

/** A longer credit is not parsed: HTML reopens unclosed tags, so its tree can grow with the square of its length. */
const LONGEST = 2000

/** A region's admin-written HTML credit as text and safe links, never rendered as HTML. */
export function parseCredit(html: string): CreditPart[] {
  if (html.length > LONGEST) return [{ text: html.replace(/<[^<>]*>/g, '').slice(0, LONGEST) }]
  const page = parse(html).childNodes.find((node) => node.nodeName === 'html')
  const body = (page as DefaultTreeAdapterTypes.Element).childNodes.find((node) => node.nodeName === 'body')
  // `<frameset>` takes the body's place.
  return body == null ? [] : creditParts(toNode(body))
}

/** A parsed node as the DOM names it. Children on demand: a credit can nest deeper than the stack. */
function toNode(node: DefaultTreeAdapterTypes.ChildNode): CreditElement | CreditNode {
  if (!('tagName' in node))
    return { childNodes: [], nodeType: 'value' in node ? 3 : 8, textContent: 'value' in node ? node.value : null }
  return {
    get childNodes() {
      return node.childNodes.map(toNode)
    },
    getAttribute: (name) => node.attrs.find((attr) => attr.prefix == null && attr.name === name)?.value ?? null,
    getAttributeNS: (namespace, name) =>
      node.attrs.find((attr) => attr.namespace === namespace && attr.name === name)?.value ?? null,
    nodeType: 1,
    tagName: node.tagName,
    textContent: null,
  }
}
