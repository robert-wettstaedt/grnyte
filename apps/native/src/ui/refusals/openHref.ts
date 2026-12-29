import type { Refusal } from '@grnyte/shared/queue/queue'
import type { Href } from 'expo-router'

const RESTORES = new Set(['ascents.create', 'ascents.update'])

/** The form that shows a refused write again, while what it is about is still on the device. */
export const openHref = ({ href, id, name }: Pick<Refusal, 'href' | 'id' | 'name'>): Href | undefined =>
  href != null && RESTORES.has(name) ? (`${href}?restore=${id}` as Href) : undefined
