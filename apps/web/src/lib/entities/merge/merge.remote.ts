import { authedQuery } from '$lib/infra/remote/authed.server'
import { mergePreviewSchema } from './dto'
import { mergePreview as body } from './preview.server'

export type { MergePreview } from './dto'

// Kept one release for tabs loaded before the merge sheet counted on the device; remove after.
export const mergePreview = authedQuery(mergePreviewSchema, body)
