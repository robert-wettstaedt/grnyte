import * as z from '$lib/components/forms/validation/zod'

export type MergePreview = {
  ascents: number
  children: number
  photos: number
  topoLinesRemoved: number
  topos: number
}

export const mergePreviewSchema = z.object({
  kind: z.enum(['areas', 'blocks', 'routes']),
  sourceId: z.number(),
  survivorId: z.number(),
})
