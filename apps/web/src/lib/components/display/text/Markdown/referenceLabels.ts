import { m } from '$lib/paraglide/messages'
import type { ReferenceLabels } from '@grnyte/shared/markdown/remark-references'

/** The tombstone and offline labels the shared reference plugin renders. */
export const referenceLabels: ReferenceLabels = {
  notFound: (type) =>
    type === 'areas'
      ? m.reference_areaNotFound()
      : type === 'blocks'
        ? m.reference_blockNotFound()
        : type === 'routes'
          ? m.reference_routeNotFound()
          : m.reference_userNotFound(),
  unavailable: (type) =>
    type === 'areas'
      ? m.reference_areaUnavailable()
      : type === 'blocks'
        ? m.reference_blockUnavailable()
        : type === 'routes'
          ? m.reference_routeUnavailable()
          : m.reference_userUnavailable(),
}
