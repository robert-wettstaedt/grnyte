import { m } from '$lib/paraglide/messages'
import type { ReferenceLabels, ReferenceType } from '@grnyte/shared/markdown/remark-references'

const notFound: Record<ReferenceType, () => string> = {
  areas: m.reference_areaNotFound,
  blocks: m.reference_blockNotFound,
  routes: m.reference_routeNotFound,
  users: m.reference_userNotFound,
}

const unavailable: Record<ReferenceType, () => string> = {
  areas: m.reference_areaUnavailable,
  blocks: m.reference_blockUnavailable,
  routes: m.reference_routeUnavailable,
  users: m.reference_userUnavailable,
}

/** The tombstone and offline labels the shared reference plugin renders. */
export const referenceLabels: ReferenceLabels = {
  notFound: (type) => notFound[type](),
  unavailable: (type) => unavailable[type](),
}
