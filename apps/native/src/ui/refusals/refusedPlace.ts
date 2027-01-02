import type { Refusal } from '@grnyte/shared/queue/queue'

const PLACES = /^(?:areas|blocks|routes)\.(?:merge|move)$/

/** What a refused move or merge was about, as `area-7`, `block-7` or `route-7`, while it is still on the device.
 *  By its number: the link of the refusal names it by uuid, which neither the map nor a route's page knows. */
export function refusedPlace({ href, name, subject }: Pick<Refusal, 'href' | 'name' | 'subject'>): string | undefined {
  if (href == null || !PLACES.test(name)) return undefined
  return /^(?:area|block|route)s:\d+$/.test(subject?.page ?? '') ? subject?.page.replace('s:', '-') : undefined
}
