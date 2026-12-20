import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { mergePreviewSchema } from '../model/dto'
import { mergePreview as body } from '../preview/preview.server'

export type { MergePreview } from '../model/dto'

// Kept one release for tabs loaded before the merge sheet counted on the device; remove after.
export const mergePreview = authedQuery(mergePreviewSchema, body)
