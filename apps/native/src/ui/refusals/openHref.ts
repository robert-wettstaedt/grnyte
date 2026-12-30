import type { Refusal } from '@grnyte/shared/queue/queue'
import type { Href } from 'expo-router'
import { codeOf } from '../../sync/refusal'

const EDITS = new Set(['areas.update', 'ascents.update', 'blocks.update', 'routes.update'])

/** The form that shows a refused write again, while what it is about is still on the device. */
export function openHref({
  href,
  id,
  message,
  name,
}: Pick<Refusal, 'href' | 'id' | 'message' | 'name'>): Href | undefined {
  // An edit form would only say that the row may not be edited, and Open takes the place of Copy.
  const opens = EDITS.has(name) ? codeOf(message ?? '') !== 'form_noPermission' : name === 'ascents.create'
  return href != null && opens ? (`${href}?restore=${id}` as Href) : undefined
}
