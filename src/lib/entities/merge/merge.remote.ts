import { authedQuery } from '$lib/remote/authed.server'
import { mergePreviewSchema } from './dto'
import { mergePreview as body } from './preview.server'

export type { MergePreview } from './dto'

export const mergePreview = authedQuery(mergePreviewSchema, body)
