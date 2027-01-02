import { Linking } from 'react-native'
import type { Openers } from '../../LinkOpeners'
import { linkTarget, ORIGIN } from './links'

/** Follows a link of a text: a place and a page through `to`, any other address through the system. */
export function openLink(url: string, to: Openers): void {
  const target = linkTarget(url, ORIGIN)
  if (target == null) return
  if ('path' in target) {
    const [, kind, id] = target.path.split('/')
    if (kind === 'areas' || kind === 'blocks') to.place(`${kind.slice(0, -1)}-${id}`)
    else to.page(target.path)
  }
  // Rejects when no app takes the link, such as a phone number on a tablet.
  else void Linking.openURL(target.url).catch(() => undefined)
}
