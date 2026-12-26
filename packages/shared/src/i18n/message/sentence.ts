/** A sentence cut into plain text and the places its caller draws, such as a name in bold. */
export type SentenceSegment<Part extends string = string> =
  { part: Part; text?: never } | { part?: never; text: string }

/** Cannot occur in a message, so it never cuts a translation in half. */
const MARK = '\u0000'

/**
 * Cuts a translated sentence around `parts`. `resolve` puts the given values into the message. The order stays the
 * translation's: German puts the participle after the object.
 */
export function splitSentence<Part extends string>(
  resolve: (params: Record<string, string>) => string,
  parts: readonly Part[],
): SentenceSegment<Part>[] {
  const marked = Object.fromEntries(parts.map((part) => [part, `${MARK}${part}${MARK}`]))
  // Each place brings two marks, so every odd piece is a part's name.
  return resolve(marked)
    .split(MARK)
    .map((piece, index): SentenceSegment<Part> => (index % 2 === 1 ? { part: piece as Part } : { text: piece }))
    .filter((segment) => segment.text !== '')
}
