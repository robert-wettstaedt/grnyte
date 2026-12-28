import type { PhrasingContent, Root } from 'mdast'
import { findAndReplace, type ReplaceFunction } from 'mdast-util-find-and-replace'
import { type Plugin } from 'unified'

const TYPES = ['areas', 'blocks', 'routes', 'users'] as const
export type ReferenceType = (typeof TYPES)[number]

/** The reference types every `!type:id!` reader and the editor share; matched case-insensitively. */
export const REFERENCE_TYPES = TYPES.join('|')
export const referenceRegex = `!(${REFERENCE_TYPES}):\\d+!`
const referenceRegexWithBase64 = `!(${REFERENCE_TYPES}):\\d+:[A-Za-z0-9+/=]+!`

/**
 * Token payload (base64-encoded into a reference) marking a target that no longer exists,
 * so it renders as an inert "… not found" tombstone instead of a link. A null byte can't
 * occur in a real entity name, so it never collides with a resolved reference.
 */
export const REFERENCE_TOMBSTONE = String.fromCharCode(0)

/**
 * The other payload that is not a name: the target may well exist, this device does not have
 * it. Offline no query can ever report itself complete, so "absent from the local replica" and
 * "deleted" are indistinguishable, and saying "not found" about a block somebody is standing under
 * would be worse than saying nothing. Kept apart from {@link REFERENCE_TOMBSTONE} so the two never
 * collapse into one message.
 */
const REFERENCE_UNAVAILABLE = String.fromCharCode(1)

/** The payload of a name still on its way, for a renderer that draws a placeholder; the PWA never writes it. */
export const REFERENCE_ARRIVING = String.fromCharCode(2)

// UTF-8 first: bare `btoa` throws on anything past Latin-1 ("Łysa", an emoji).
export const encodeReferencePayload = (text: string): string =>
  btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(''))

// null for a payload that is not ours, which `atob` or the decoder would throw on.
const decodeReferencePayload = (base64: string): null | string => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)))
  } catch {
    return null
  }
}

export type EncloseOptions = 'anchor' | 'strong'

export type MarkdownReferencesIds = Record<ReferenceType, number[]>

export const getReferences = (markdown: string): MarkdownReferencesIds => {
  const matchesIterator = markdown.matchAll(new RegExp(referenceRegex, 'gi'))
  const matches = Array.from(matchesIterator ?? []).reverse()

  const references: MarkdownReferencesIds = { areas: [], blocks: [], routes: [], users: [] }

  matches.forEach((match) => {
    // Lowercased: the match is case-insensitive, the keys are not.
    const [type, id] = match[0]
      .trim()
      .substring(1, match[0].length - 1)
      .toLowerCase()
      .split(':') as [ReferenceType, string]

    const idNumber = Number(id)
    if (Number.isNaN(idNumber)) {
      return
    }

    references[type] = [...references[type], idNumber]
  })

  return references
}

export interface MarkdownReference {
  id: number
  /** The target no longer exists: render a tombstone rather than resolving `name`. */
  missing?: boolean
  name: string
  type: ReferenceType
  /** The target is not in this device's local store, and offline we cannot find out why. */
  unavailable?: boolean
}

export const enrichMarkdownWithReferences = (markdown: string, refs: readonly MarkdownReference[]): string => {
  let enrichedMarkdown = markdown

  refs.forEach(({ id, missing, name, type, unavailable }) => {
    const payload = encodeReferencePayload(unavailable ? REFERENCE_UNAVAILABLE : missing ? REFERENCE_TOMBSTONE : name)
    enrichedMarkdown = enrichedMarkdown.replace(new RegExp(`!${type}:${id}!`, 'gi'), `!${type}:${id}:${payload}!`)
  })

  return enrichedMarkdown
}

/** The library holds no message runtime, so the caller passes its translated labels. */
export interface ReferenceLabels {
  /** For a reference whose target was deleted. */
  notFound: (type: ReferenceType) => string
  /** For a reference this device cannot resolve. */
  unavailable: (type: ReferenceType) => string
}

const ARRIVING_TEXT = '…'

/** Plain text with a name for each reference, "…" for one that `references` does not hold: it is on its way. */
export const referencesAsText = (
  text: string,
  references: readonly MarkdownReference[],
  labels: ReferenceLabels,
): string =>
  text.replace(new RegExp(referenceRegex, 'gi'), (token) => {
    const [type, id] = token.slice(1, -1).toLowerCase().split(':') as [ReferenceType, string]
    const reference = references.find((ref) => ref.type === type && ref.id === Number(id))
    if (reference == null) return ARRIVING_TEXT
    if (reference.unavailable) return labels.unavailable(type)
    if (reference.missing) return labels.notFound(type)
    return shownName(type, reference.name)
  })

const shownName = (type: ReferenceType, name: string) => (type === 'users' ? `@${name}` : name)

interface RemarkReferencesOptions {
  encloseReferences?: EncloseOptions
  labels: ReferenceLabels
}

/**
 * Deleted target, or one this device cannot see right now: inert, muted text either way, and
 * never a link to a page that would render a spinner or a 404. Nothing for a name.
 */
function placeholderFor(
  decoded: null | string,
  type: ReferenceType,
  labels: ReferenceLabels,
): PhrasingContent | undefined {
  if (decoded === REFERENCE_ARRIVING) {
    return { children: [{ type: 'text', value: ARRIVING_TEXT }], data: { arriving: true }, type: 'strong' }
  }
  if (decoded !== REFERENCE_TOMBSTONE && decoded !== REFERENCE_UNAVAILABLE) return undefined
  return {
    children: [
      { type: 'text', value: decoded === REFERENCE_TOMBSTONE ? labels.notFound(type) : labels.unavailable(type) },
    ],
    data: { hName: 'span', hProperties: { class: 'reference-missing' }, missing: true },
    type: 'strong',
  }
}

export const remarkReferences: Plugin<[RemarkReferencesOptions], Root> = ({ encloseReferences = 'anchor', labels }) => {
  const replaceReferences: ReplaceFunction = (value) => {
    if (typeof value !== 'string') {
      return []
    }

    const [rawType, id, base64] = value
      .trim()
      .substring(1, value.length - 1)
      .split(':')
    // Lowercased: the match is case-insensitive, the labels and the URL are not.
    const type = rawType.toLowerCase() as ReferenceType
    const decoded = base64 == null ? null : decodeReferencePayload(base64)

    const placeholder = placeholderFor(decoded, type, labels)
    if (placeholder != null) return [placeholder]

    const name = decoded ?? `${type}:${id}`

    const strong: PhrasingContent = {
      children: [{ type: 'text', value: shownName(type, name) }],
      type: 'strong',
    }

    return [
      encloseReferences === 'strong'
        ? strong
        : {
            children: [strong],
            type: 'link',
            // By id, like every other type, even though a mention READS as a name: `/users/[id]`
            // parses its parameter with `Number()`, so a username landed on a page querying for
            // `NaN` and every mention in the app rendered a link to a 404.
            url: `/${type}/${id}`,
          },
    ]
  }

  return (tree) => {
    findAndReplace(tree, [[new RegExp(referenceRegexWithBase64, 'gi'), replaceReferences]])
  }
}
