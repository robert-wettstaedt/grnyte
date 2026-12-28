import type { ReferenceLabels } from '@grnyte/shared/markdown/remark-references'
import { m } from '../../paraglide/messages'

/** What stands in a text for a target without a name. */
export const referenceLabels: ReferenceLabels = {
  notFound: (type) =>
    ({
      areas: m.reference_areaNotFound(),
      blocks: m.reference_blockNotFound(),
      routes: m.reference_routeNotFound(),
      users: m.reference_userNotFound(),
    })[type],
  unavailable: (type) =>
    ({
      areas: m.reference_areaUnavailable(),
      blocks: m.reference_blockUnavailable(),
      routes: m.reference_routeUnavailable(),
      users: m.reference_userUnavailable(),
    })[type],
}
