import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { mergePreviewSchema } from '../guidebook/merge/model/dto'
import { mergePreview as body } from '../guidebook/merge/preview/preview.server'

export type { MergePreview } from '../guidebook/merge/model/dto'

// Kept one release for tabs loaded before the merge sheet counted on the device; remove after.
export const mergePreview = authedQuery(mergePreviewSchema, body)
