import type { Refusal } from '@grnyte/shared/queue/queue'
import type { Href } from 'expo-router'
import { codeOf } from '../../sync/refusal'

const EDITS = new Set(['areas.update', 'ascents.update', 'blocks.update', 'routes.update'])

/** The form that shows a refused write again, while what it is about is still on the device. */
export function openHref({
  field,
  href,
  id,
  message,
  name,
}: Pick<Refusal, 'field' | 'href' | 'id' | 'message' | 'name'>): Href | undefined {
  // A form would only say that the row may not be changed, and Open takes the place of Copy.
  const allowed = codeOf(message ?? '') !== 'form_noPermission'
  // Refused for its parent, a new area needs another place, which its form cannot pick yet.
  const opens = EDITS.has(name)
    ? allowed
    : name === 'areas.create'
      ? allowed && field !== 'parentFk'
      : name === 'ascents.create'
  if (href == null || !opens) return undefined
  return `${href}${href.includes('?') ? '&' : '?'}restore=${id}` as Href
}
