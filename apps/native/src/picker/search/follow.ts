/** The texts the search field reported since the caller's text last met one of them, its own first. */
export type Followed = readonly string[]

export const START = (text: string): Followed => [text]

/** The field reported a text. One that is the caller's `query` already leaves nothing to catch up with. */
export const reported = (seen: Followed, text: string, query: string): Followed =>
  text === query ? START(text) : [...seen, text]

/** The caller's text arrived. One the field reported is typing that caught up, also late: any other is the caller's
 *  own, such as the empty text after a result was opened, and is written into the field. */
export function caughtUp(seen: Followed, query: string): { state: Followed; write: boolean } {
  const at = seen.indexOf(query)
  if (at === -1) return { state: START(query), write: true }
  return { state: seen.slice(at), write: false }
}
